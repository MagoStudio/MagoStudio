import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { eq } from "drizzle-orm";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("electron", () => ({
  app: { isPackaged: false, getAppPath: () => process.cwd() },
  nativeImage: {
    createFromBuffer: (bytes: Buffer) => ({
      isEmpty: () => bytes.toString() !== "valid image",
      getSize: () => ({ width: 32, height: 32 }),
      toPNG: () => bytes,
      resize: () => ({ toJPEG: () => Buffer.from("thumbnail") })
    })
  }
}));

import { CloudRenderSubmitService } from "../cloud/cloudRenderSubmitService";
import { ImageRenderService } from "../imageRenders/imageRenderService";
import { listLibraryIssues } from "../libraryHealth";
import { ComfyScriptProjectClient } from "../scriptProjects/comfyScriptProjectClient";

import { DatabaseManager } from "./databaseManager";
import { ProjectRepository } from "./projectRepository";
import {
  assets,
  clips,
  cloudRenderJobs,
  imageRenderJobs,
  projects,
  scriptProjectSnapshots,
  shots,
  tracks
} from "./schema";
import { ScriptProjectSnapshotRepository } from "./scriptProjectSnapshotRepository";

const roots: string[] = [];
const managers: DatabaseManager[] = [];
afterEach(async () => {
  managers.splice(0).forEach((manager) => manager.close());
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true });
});
const library = async () => {
  const root = await mkdtemp(path.join(tmpdir(), "mago-resilience-"));
  roots.push(root);
  const manager = new DatabaseManager();
  managers.push(manager);
  await manager.open(root);
  const repository = new ProjectRepository(manager, async () => root);
  return { root, manager, repository };
};

it("keeps a queued run when an active run saves progress concurrently", async () => {
  const { manager, root } = await library();
  const snapshots = new ScriptProjectSnapshotRepository(
    manager,
    async () => root
  );
  await snapshots.putPlan("project", "active", { status: "RUNNING" });

  await Promise.all([
    snapshots.putPlan("project", "queued", { status: "PENDING" }),
    snapshots.putPlan("project", "active", { status: "COMPLETED" })
  ]);

  expect(await snapshots.getPlan("queued")).toEqual({ status: "PENDING" });
  expect(await snapshots.getPlan("active")).toEqual({ status: "COMPLETED" });
});

it("creates the first Shot with a local Generate Video project", async () => {
  const { repository } = await library();
  const project = await repository.create({
    name: "Generate",
    description: "",
    settings: { type: "text_to_video" }
  });
  expect(project).toMatchObject({
    type: "text_to_video",
    timelines: [expect.objectContaining({ id: expect.any(String) })]
  });
});

it("keeps a damaged project listed with a warning and refuses to overwrite its saved settings", async () => {
  const { manager, repository } = await library();
  const project = await repository.create({
    name: "Damaged project",
    description: "",
    settings: {}
  });
  await manager
    .get()
    .update(projects)
    .set({ settingsJson: "{broken" })
    .where(eq(projects.id, project.id));
  expect(await repository.list()).toEqual([
    expect.objectContaining({ id: project.id })
  ]);
  expect(listLibraryIssues()).toEqual([
    expect.objectContaining({ projectId: project.id, kind: "project" })
  ]);
  await expect(
    repository.update({
      projectId: project.id,
      name: "Replacement",
      description: "",
      settings: {}
    })
  ).rejects.toThrow("Could not read");
  const [original] = await manager
    .get()
    .select()
    .from(projects)
    .where(eq(projects.id, project.id));
  expect(original.settingsJson).toBe("{broken");
});
it("refuses empty fallback reads and writes for a damaged script snapshot", async () => {
  const { manager, root } = await library();
  const snapshots = new ScriptProjectSnapshotRepository(
    manager,
    async () => root
  );
  await snapshots.put({
    projectId: "script",
    state: { shots: [] },
    metadataOnly: true
  });
  await manager
    .get()
    .update(scriptProjectSnapshots)
    .set({ stateJson: "broken" });
  await expect(snapshots.get("script")).rejects.toThrow("Could not read");
  await expect(
    snapshots.put({
      projectId: "script",
      state: { shots: [] },
      metadataOnly: true
    })
  ).rejects.toThrow("Could not read");
  expect(
    (await manager.get().select().from(scriptProjectSnapshots))[0].stateJson
  ).toBe("broken");
});

const render = async (
  status: string,
  requestJson = '{"settings":{},"referenceImageIds":[],"frame":0}',
  providerRequestId: string | null = null
) => {
  const { root, manager } = await library();
  const database = manager.get();
  await database.insert(projects).values({ id: "project", name: "Project" });
  await database
    .insert(shots)
    .values({ id: "shot", projectId: "project", name: "Shot" });
  await database.insert(tracks).values({
    id: "track",
    projectId: "project",
    shotId: "shot",
    name: "Track",
    type: "image"
  });
  const output = path.join(root, "renders", "images", "job", "output.png");
  await mkdir(path.dirname(output), { recursive: true });
  await database.insert(assets).values({
    id: "asset",
    name: "Render",
    type: "image",
    sourcePath: output,
    status
  });
  await database
    .insert(clips)
    .values({ id: "clip", trackId: "track", assetId: "asset", name: "Clip" });
  await database.insert(imageRenderJobs).values({
    id: "job",
    projectId: "project",
    shotId: "shot",
    trackId: "track",
    clipId: "clip",
    assetId: "asset",
    model: "qwen",
    status,
    requestJson,
    providerRequestId
  });
  const service = new ImageRenderService(
    manager,
    async () => root,
    async () => "http://localhost:8188"
  );
  const job = async () =>
    (await manager.get().select().from(imageRenderJobs))[0];
  return { root, manager, service, output, job };
};

it("reuses the local job if a recovered cloud image clip was already registered", async () => {
  const { root, manager } = await render("FINISHED");
  const service = new CloudRenderSubmitService(manager, async () => root);
  const registration = {
    projectId: "project",
    shotId: "shot",
    name: "Sunrise",
    frame: 0,
    model: "gpt_image_2_6_t2i",
    cloudAssetId: "cloud-asset",
    cloudClipId: "cloud-clip",
    settings: { prompt: "Sunrise" }
  };
  const first = await service.registerImage(registration);
  expect(await service.registerImage(registration)).toEqual(first);
  expect(await manager.get().select().from(cloudRenderJobs)).toHaveLength(1);
});
it.each(["qwen_image_2512_local", "flux2_klein_4b_q8_local"] as const)(
  "rejects an oversized %s edit before creating a job",
  async (model) => {
    const { manager, service } = await render("FINISHED");
    await expect(
      service.submit({
        projectId: "project",
        shotId: "shot",
        frame: 0,
        name: "Edit",
        model,
        sourceAssetId: "source",
        referenceImageIds: ["one", "two", "three"],
        settings: {}
      })
    ).rejects.toThrow("3 input images including the source");
    expect(await manager.get().select().from(imageRenderJobs)).toHaveLength(1);
  }
);

it("keeps a Director image cancelled when its prompt is returned after cancellation", async () => {
  const { manager, service, job } = await render("PENDING");
  await manager
    .get()
    .update(imageRenderJobs)
    .set({ model: "qwen_image_2512_local" })
    .where(eq(imageRenderJobs.id, "job"));
  const provider = vi
    .spyOn(ComfyScriptProjectClient.prototype, "submitImage")
    .mockImplementation(async () => {
      await service.cancel("job");
      return "late-prompt";
    });
  const cancel = vi
    .spyOn(ComfyScriptProjectClient.prototype, "cancelImage")
    .mockResolvedValue(undefined);
  try {
    await service.kick();
    expect(provider).toHaveBeenCalledOnce();
    expect(cancel).toHaveBeenCalledWith("late-prompt");
    expect((await job()).status).toBe("CANCELLED");
    const [asset] = await manager.get().select().from(assets);
    expect(asset.status).toBe("CANCELLED");
  } finally {
    provider.mockRestore();
    cancel.mockRestore();
  }
});

it("submits a Director image without waiting and resumes the saved prompt after restart", async () => {
  const { root, manager, service, job } = await render("PENDING");
  await manager
    .get()
    .update(imageRenderJobs)
    .set({ model: "qwen_image_2512_local" })
    .where(eq(imageRenderJobs.id, "job"));
  const submit = vi
    .spyOn(ComfyScriptProjectClient.prototype, "submitImage")
    .mockResolvedValue("director-prompt");
  const poll = vi
    .spyOn(ComfyScriptProjectClient.prototype, "pollImage")
    .mockResolvedValue({
      state: "finished",
      bytes: Buffer.from("valid image")
    });
  try {
    await service.kick();
    expect(poll).not.toHaveBeenCalled();
    expect(await job()).toMatchObject({
      status: "INQUEUE",
      providerRequestId: "director-prompt"
    });
    expect(JSON.parse((await job()).requestJson)).toMatchObject({
      comfyEndpoint: "http://localhost:8188"
    });

    const restarted = new ImageRenderService(
      manager,
      async () => root,
      async () => {
        throw new Error("Should read the saved endpoint");
      }
    );
    await restarted.reconcileInterruptedRenders();
    await restarted.kick();
    expect(submit).toHaveBeenCalledOnce();
    expect(poll).toHaveBeenCalledWith(
      "director-prompt",
      "qwen_image_2512_local",
      false
    );
    expect((await job()).status).toBe("FINISHED");
  } finally {
    submit.mockRestore();
    poll.mockRestore();
  }
});
it("recognises an output published before its database completion was committed", async () => {
  const { service, output, job } = await render("INPROGRESS");
  await writeFile(output, "valid image");
  await service.reconcileInterruptedRenders();
  expect((await job()).status).toBe("FINISHED");
  expect(await readFile(output, "utf8")).toBe("valid image");
});
it.each(["missing", "empty", "unreadable"])(
  "marks an interrupted %s output failed instead of leaving it stuck",
  async (kind) => {
    const { service, output, job } = await render("INPROGRESS");
    if (kind !== "missing")
      await writeFile(output, kind === "empty" ? "" : "broken image");
    await service.reconcileInterruptedRenders();
    expect((await job()).status).toBe("ERROR");
  }
);
it("retains a provider request for polling after restart", async () => {
  const { service, job } = await render(
    "INQUEUE",
    '{"settings":{},"referenceImageIds":[],"frame":0}',
    "saved-prompt"
  );
  await service.reconcileInterruptedRenders();
  expect((await job()).status).toBe("INQUEUE");
  expect((await job()).providerRequestId).toBe("saved-prompt");
});
it("marks invalid persisted Comfy request data failed without an endless retry", async () => {
  const { service, job } = await render(
    "INQUEUE",
    "broken json",
    "saved-prompt"
  );
  await service.kick();
  expect((await job()).status).toBe("ERROR");
});
it("shows a damaged job as a failed queue entry instead of rejecting the whole queue", async () => {
  const { service } = await render("INQUEUE", "broken json", "saved-prompt");
  const queue = await service.listQueue();
  expect(queue[0]).toMatchObject({
    id: "job",
    status: "ERROR",
    active: false,
    error: { error_type: "saved_data_error" }
  });
});
it("marks a completed render with a missing file unavailable", async () => {
  const { service, job } = await render("FINISHED");
  await service.reconcileInterruptedRenders();
  expect((await job()).status).toBe("ERROR");
});
