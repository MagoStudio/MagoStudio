import { getImg2ImgRenderStatus } from "@home/components/Navbar/Img2ImgModalV2/hooks/useGetImg2ImgRenderStatus";
import { RenderMode } from "@hooks/types";
import { createClip } from "@tests/factories/clip";
import { afterEach, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";

import {
  PendingCloudImageRenderError,
  recoverLocalCloudImageProjectRenders
} from "./localCloudImageProjectRenders";
import { postImageProjectRender } from "./postImageProjectRender";

const { syncCloudProjectMetadata, ensureCloudMirrorOfLocalProject } =
  vi.hoisted(() => ({
    syncCloudProjectMetadata: vi.fn(),
    ensureCloudMirrorOfLocalProject: vi.fn()
  }));
vi.mock("@domains/cloud/ensureCloudMirrorOfLocalProject", () => ({
  ensureCloudMirrorOfLocalProject
}));
vi.mock("@domains/scriptProject/syncCloudScriptProjects", () => ({
  syncCloudProjectMetadata
}));
vi.mock("@/platform/localDesktop", () => ({
  isLocalApp: true,
  getLocalDesktopApi: () => window.mago
}));

const installDesktop = (origin: "local" | "cloud") => {
  const links = {
    get: vi.fn().mockResolvedValue(null),
    put: vi.fn().mockImplementation(async (link) => {
      links.get.mockResolvedValue(structuredClone(link));
    })
  };
  const registerImage = vi.fn().mockResolvedValue({});
  Object.defineProperty(window, "mago", {
    configurable: true,
    value: {
      account: { mode: "cloud" },
      projects: { get: async () => ({ origin }) },
      imageRenders: { listQueue: async () => [] },
      cloud: { links, renders: { registerImage, listQueue: async () => [] } }
    }
  });
  return { links, registerImage };
};

const payload = {
  timeline_id: "shot",
  img_file_type: "png",
  render_model: "gpt_image_2_6_t2i",
  render_mode: RenderMode.CREDITS,
  settings: {
    prompt: "sunrise",
    width: 1024,
    height: 1024,
    image_project_settings_tab: "create",
    image_project_aspect_ratio: "1:1"
  }
} as const;
const cloudClip = { id: "cloud-clip", asset: { id: "cloud-asset" } };

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  Reflect.deleteProperty(window, "mago");
});

it("refreshes the cloud Image project after submission and reads a mirrored clip's cloud status", async () => {
  installDesktop("cloud");
  const post = vi
    .spyOn(backendApiClient, "post")
    .mockResolvedValue({ data: {} });
  syncCloudProjectMetadata.mockResolvedValue(undefined);
  const url = "https://bucket.s3.amazonaws.com/result.png";
  const get = vi
    .spyOn(backendApiClient, "get")
    .mockResolvedValue({ data: { render_status: "success", output_url: url } });
  await postImageProjectRender("project", payload);
  expect(post).toHaveBeenCalledWith("/assets/img2img/render", payload, {
    shouldFailWhenOffline: true
  });
  expect(syncCloudProjectMetadata).toHaveBeenCalledWith("project");
  expect((await getImg2ImgRenderStatus("clip", "project")).output_url).toBe(
    "mago-media://cloud-storage/?url=" + encodeURIComponent(url)
  );
  expect(get).toHaveBeenCalledWith("/assets/img2img/status/clip");
});

it("recovers an accepted paid render from its timeline when the submission response was lost", async () => {
  const { links, registerImage } = installDesktop("local");
  ensureCloudMirrorOfLocalProject.mockResolvedValue("cloud-project");
  const post = vi
    .spyOn(backendApiClient, "post")
    .mockResolvedValueOnce({ data: { id: "cloud-timeline" } })
    .mockImplementationOnce(async () => {
      expect(await links.get()).toMatchObject({
        data: { pending: [{ timelineId: "cloud-timeline", shotId: "shot" }] }
      });
      throw new Error("Connection closed before the response arrived");
    });
  const get = vi
    .spyOn(backendApiClient, "get")
    .mockResolvedValueOnce({ data: { layers: [] } })
    .mockResolvedValueOnce({ data: { layers: [{ clips: [cloudClip] }] } });

  await expect(
    postImageProjectRender("project", payload)
  ).rejects.toBeInstanceOf(PendingCloudImageRenderError);
  await expect(
    postImageProjectRender("project", payload)
  ).rejects.toBeInstanceOf(PendingCloudImageRenderError);
  await expect(
    recoverLocalCloudImageProjectRenders("project")
  ).resolves.toEqual({
    recovered: 1,
    remaining: []
  });

  expect(get).toHaveBeenLastCalledWith("/timeline/cloud-timeline");
  expect(post).toHaveBeenCalledTimes(2);
  expect(registerImage).toHaveBeenCalledOnce();
  expect(registerImage).toHaveBeenCalledWith(
    expect.objectContaining({
      projectId: "project",
      shotId: "shot",
      cloudClipId: cloudClip.id
    })
  );
});

it("retries local registration with the saved IDs and skips another paid submission", async () => {
  const { registerImage } = installDesktop("local");
  ensureCloudMirrorOfLocalProject.mockResolvedValue("cloud-project");
  const post = vi
    .spyOn(backendApiClient, "post")
    .mockResolvedValueOnce({ data: { id: "cloud-timeline" } })
    .mockResolvedValueOnce({ data: { clips: [cloudClip] } });
  registerImage.mockRejectedValueOnce(new Error("Library write failed"));
  const get = vi.spyOn(backendApiClient, "get");

  await expect(
    postImageProjectRender("project", payload)
  ).rejects.toBeInstanceOf(PendingCloudImageRenderError);
  await postImageProjectRender("project", payload);

  expect(registerImage).toHaveBeenCalledTimes(2);
  expect(registerImage.mock.calls[0]).toEqual(registerImage.mock.calls[1]);
  expect(post).toHaveBeenCalledTimes(2);
  expect(get).not.toHaveBeenCalled();
});

it("keeps a missing local clip lookup inside the library", async () => {
  installDesktop("local");
  const get = vi.spyOn(backendApiClient, "get");
  await expect(getImg2ImgRenderStatus("clip", "project")).rejects.toThrow(
    "Local image render not found"
  );
  expect(get).not.toHaveBeenCalled();
});

it("reads cached cloud image bytes offline without contacting staging", async () => {
  installDesktop("cloud");
  Object.defineProperty(window.mago!.account, "mode", { value: "offline" });
  const get = vi.spyOn(backendApiClient, "get");
  const clip = createClip({
    id: "done",
    data: { status: "success", settings: { prompt: "boat" } }
  });
  clip.asset.filepath = "mago-media://asset/saved";
  clip.asset.data.cloudMirror = true;
  clip.asset.data.status = "ingested";
  await expect(
    getImg2ImgRenderStatus("done", "project", clip)
  ).resolves.toMatchObject({
    render_status: "success",
    output_url: clip.asset.filepath,
    data: { settings: { prompt: "boat" } }
  });
  await expect(
    getImg2ImgRenderStatus("missing", "project", clip)
  ).rejects.toThrow("Local image render not found");
  expect(get).not.toHaveBeenCalled();
});
