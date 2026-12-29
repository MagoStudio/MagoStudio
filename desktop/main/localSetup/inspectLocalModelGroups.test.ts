import { rename } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const filesOnDisk = vi.hoisted(
  () => new Map<string, { isDirectory: boolean; size: number }>()
);
let modified = 0;
vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn(),
  rename: vi.fn(async (from: string, to: string) => {
    filesOnDisk.set(to, filesOnDisk.get(from)!);
    filesOnDisk.delete(from);
  }),
  statfs: async () => ({ bavail: 100, bsize: 1024 ** 3 }),
  readFile: async () => JSON.stringify({ sha256: COMFY_STARTER_BUNDLE.sha256 }),
  readdir: async (directory: string) =>
    [...filesOnDisk.keys()]
      .filter((file) => file.startsWith(directory + path.sep))
      .map((file) => path.relative(directory, file)),
  stat: async (absolutePath: string) => {
    const entry = filesOnDisk.get(absolutePath);
    if (!entry) throw Object.assign(new Error("missing"), { code: "ENOENT" });
    return {
      isFile: () => !entry.isDirectory,
      isDirectory: () => entry.isDirectory,
      size: entry.size,
      mtimeMs: modified
    };
  }
}));

import type { LocalModelGroupId } from "../../shared/localModelGroups";
import {
  COMFY_STARTER_BUNDLE,
  QWEN38_TEXT_MODEL_FILES,
  type LocalModelFile
} from "../../shared/localModelManifest";

import previousMinimal from "./fixtures/minimal-0.21.2.json";
import { hashFile } from "./hashFile";
import {
  inspectLocalModelGroups,
  installedModelGroupHashes
} from "./inspectLocalModelGroups";
import { listModelGroupItems } from "./listModelGroupItems";
import { resolveStarterEnginePaths } from "./resolveStarterEnginePaths";
import { resumableDownload } from "./resumableDownload";
import { StarterInstaller } from "./starterInstaller";

const LOCAL_MODELS_ROOT = path.resolve("/models-root");
vi.mock("./hashFile", () => ({ hashFile: vi.fn() }));
vi.mock("./resumableDownload", () => ({ resumableDownload: vi.fn() }));
const LOCAL_LLM_VARIANT = "qwen38-27b-w4a8";
const textModelFile: LocalModelFile =
  QWEN38_TEXT_MODEL_FILES[LOCAL_LLM_VARIANT];
const previousTextModelRevisions = [
  {
    revision: "same-size revision",
    bytes: textModelFile.bytes,
    sha256: "8c2a45ff85e7674ca185ec8eb6cdeab0e617ed9d8018caed0b64380eb2a67a5e"
  },
  {
    revision: "smaller revision",
    bytes: textModelFile.bytes - 1,
    sha256: "8601193d3d5760c37fb8ce1b43afebc69df5fb24e1fbc5a547c32e2200305276"
  }
];

const declarePreviousTextModel = (previous: {
  bytes: number;
  sha256: string;
}) => {
  textModelFile.previousVersion = {
    url: "https://example.test/previous.safetensors",
    bytes: previous.bytes,
    sha256: previous.sha256
  };
};

const putGroupOnDisk = (groupId: LocalModelGroupId) => {
  for (const item of listModelGroupItems({
    groupId,
    selectedModelGroupVariants: { "local-llm": LOCAL_LLM_VARIANT },
    localModelsRoot: LOCAL_MODELS_ROOT
  }))
    filesOnDisk.set(item.absolutePath, {
      isDirectory: item.kind === "node-pack",
      size: item.kind === "model-file" ? item.bytes : 0
    });
};

const settingsWith = (
  installedModelGroups: Partial<Record<LocalModelGroupId, string[]>>
) => ({
  getLocalModelsRoot: async () => LOCAL_MODELS_ROOT,
  getSelectedModelGroupVariants: async () => ({
    "local-llm": LOCAL_LLM_VARIANT
  }),
  getInstalledModelGroups: async () => installedModelGroups,
  recordInstalledModelGroup: vi.fn(async () => {})
});

const localLlmFixture = (size?: number) => {
  const model = listModelGroupItems({
    groupId: "local-llm",
    selectedModelGroupVariants: { "local-llm": LOCAL_LLM_VARIANT },
    localModelsRoot: LOCAL_MODELS_ROOT
  }).find((item) => item.kind === "model-file")!;
  filesOnDisk.set(model.absolutePath, {
    isDirectory: false,
    size: size ?? model.bytes
  });
  return { model };
};

const installerFixture = (bytes: number, recorded: boolean) => {
  vi.stubGlobal(
    "process",
    Object.create(process, { platform: { value: "win32" } })
  );
  const paths = resolveStarterEnginePaths(LOCAL_MODELS_ROOT);
  for (const file of [
    paths.embeddedPython,
    path.join(paths.comfyDirectory, "main.py")
  ])
    filesOnDisk.set(file, { isDirectory: false, size: 1 });
  putGroupOnDisk("minimal");
  const { model } = localLlmFixture(bytes);
  const installed: Partial<Record<LocalModelGroupId, string[]>> = recorded
    ? { "local-llm": [] }
    : {};
  const settings = {
    ...settingsWith(installed),
    getScriptTextVariantOverride: async () => LOCAL_LLM_VARIANT,
    setSelectedModelGroupVariant: vi.fn(),
    setVlmBackend: vi.fn(),
    hasCompletedLocalSetup: async () => true,
    markLocalSetupCompleted: vi.fn(),
    recordInstalledModelGroup: vi.fn(
      async (id: LocalModelGroupId, hashes: string[]) => {
        installed[id] = hashes;
      }
    )
  };
  const installer = new StarterInstaller(settings);
  const run = async (phase: "done" | "error" = "done") => {
    await installer.start({ modelGroupIds: ["local-llm"] });
    await vi.waitFor(() => expect(installer.status()).toMatchObject({ phase }));
  };
  return { installer, settings, installed, model, run };
};

describe("inspectLocalModelGroups", () => {
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    delete textModelFile.previousVersion;
    modified++;
    vi.mocked(rename).mockClear();
    vi.mocked(hashFile).mockReset();
    vi.mocked(resumableDownload).mockReset();
    filesOnDisk.clear();
    filesOnDisk.set(resolveStarterEnginePaths(LOCAL_MODELS_ROOT).engineMarker, {
      isDirectory: false,
      size: 1
    });
  });

  it("reuses W4A8 recorded for Local LLM when upgrading Minimal", async () => {
    putGroupOnDisk("minimal");
    const { model } = localLlmFixture();
    const settings = settingsWith({ minimal: [], "local-llm": [model.sha256] });
    const { groups } = await inspectLocalModelGroups(settings);
    const minimal = groups.find((group) => group.groupId === "minimal")!;
    expect(minimal.missingItems.some((item) => item.name === model.name)).toBe(
      false
    );
    expect(minimal.missingItems).toContainEqual(
      expect.objectContaining({ name: "ComfyUI-H3-Text-Encoders" })
    );
  });

  it("records a complete install made before group records existed", async () => {
    putGroupOnDisk("minimal");
    const settings = settingsWith({});

    const { isGetStartedInstall, groups } =
      await inspectLocalModelGroups(settings);

    expect(isGetStartedInstall).toBe(true);
    expect(groups.find((group) => group.groupId === "minimal")?.state).toBe(
      "installed"
    );
    expect(settings.recordInstalledModelGroup).toHaveBeenCalledTimes(2);
    expect(settings.recordInstalledModelGroup).toHaveBeenCalledWith(
      "local-llm",
      [textModelFile.sha256]
    );
    expect(settings.recordInstalledModelGroup).toHaveBeenCalledWith(
      "minimal",
      expect.arrayContaining([expect.stringMatching(/^[a-f0-9]{64}$/)])
    );
  });

  it("adds the W4A8 encoder, adapter, node pack and three Pika files to an earlier Minimal install", async () => {
    const items = listModelGroupItems({
      groupId: "minimal",
      selectedModelGroupVariants: {},
      localModelsRoot: LOCAL_MODELS_ROOT
    });
    for (const item of previousMinimal)
      filesOnDisk.set(path.join(LOCAL_MODELS_ROOT, item.path), {
        isDirectory: item.size === null,
        size: item.size ?? 0
      });
    const newFiles = items.filter(
      (item) =>
        item.name.startsWith("pika_h3_flex_") ||
        item.name === "ComfyUI-H3-Text-Encoders" ||
        item.name === "qwen3.8_27b_w4a8.safetensors" ||
        item.name.startsWith("minimax_h3_32b_pk_")
    );
    expect(newFiles).toHaveLength(6);
    const { groups } = await inspectLocalModelGroups(
      settingsWith({ minimal: previousMinimal.map((item) => item.sha256) })
    );
    expect(groups.find((group) => group.groupId === "minimal")).toMatchObject({
      state: "partial",
      missingItems: newFiles
    });
    putGroupOnDisk("minimal");
    const updated = await inspectLocalModelGroups(
      settingsWith({ minimal: items.map((item) => item.sha256) })
    );
    expect(
      updated.groups.find((group) => group.groupId === "minimal")
    ).toMatchObject({ state: "installed", missingItems: [] });
    for (const item of previousMinimal)
      expect(filesOnDisk.has(path.join(LOCAL_MODELS_ROOT, item.path))).toBe(
        true
      );
  });

  it("recognizes models moved to subfolders in an offline installation", async () => {
    putGroupOnDisk("minimal");
    const models = [...filesOnDisk].filter(
      ([file, info]) => !info.isDirectory && file.endsWith(".safetensors")
    );
    for (const [file, info] of models) {
      filesOnDisk.delete(file);
      filesOnDisk.set(
        path.join(path.dirname(file), "archive", "v1", path.basename(file)),
        info
      );
    }
    const { groups } = await inspectLocalModelGroups(settingsWith({}));
    expect(groups.find((group) => group.groupId === "minimal")).toMatchObject({
      state: "installed",
      missingItems: []
    });
  });

  it("checks only the Local LLM variant saved in Settings", async () => {
    putGroupOnDisk("local-llm");

    const { groups } = await inspectLocalModelGroups(settingsWith({}));

    expect(groups.find((group) => group.groupId === "local-llm")?.state).toBe(
      "installed"
    );
  });

  it.each(previousTextModelRevisions)(
    "keeps a recorded $revision installed without rehashing or updating its record",
    async ({ bytes, sha256 }) => {
      declarePreviousTextModel({ bytes, sha256 });
      const { model } = localLlmFixture(bytes);
      const installed = [sha256];
      const nestedPath = path.join(
        path.dirname(model.absolutePath),
        "subfolder",
        model.name
      );
      filesOnDisk.delete(model.absolutePath);
      filesOnDisk.set(nestedPath, { isDirectory: false, size: bytes });
      const settings = settingsWith({ "local-llm": installed });
      const inspect = async () =>
        (await inspectLocalModelGroups(settings)).groups.find(
          (group) => group.groupId === "local-llm"
        );
      const group = await inspect();
      expect(group).toMatchObject({
        state: "installed",
        missingItems: []
      });
      expect(await installedModelGroupHashes(group!, installed)).toEqual(
        installed
      );
      expect(hashFile).not.toHaveBeenCalled();
      expect(settings.recordInstalledModelGroup).not.toHaveBeenCalled();
      filesOnDisk.delete(nestedPath);
      expect(await inspect()).toMatchObject({
        state: "partial",
        missingItems: [model]
      });
    }
  );

  it.each(previousTextModelRevisions)(
    "identifies an unrecorded $revision before writing an install record",
    async ({ bytes, sha256 }) => {
      declarePreviousTextModel({ bytes, sha256 });
      const { model } = localLlmFixture(bytes);
      const settings = settingsWith({});
      vi.mocked(hashFile)
        .mockResolvedValueOnce(sha256)
        .mockResolvedValueOnce("wrong");
      const { groups } = await inspectLocalModelGroups(settings);
      const group = groups.find(
        (candidate) => candidate.groupId === "local-llm"
      )!;
      expect(settings.recordInstalledModelGroup).toHaveBeenCalledWith(
        "local-llm",
        [sha256]
      );
      expect(await installedModelGroupHashes(group, [])).toEqual([sha256]);
      modified++;
      await expect(installedModelGroupHashes(group, [])).rejects.toThrow(
        model.name
      );
      filesOnDisk.set(model.absolutePath, {
        isDirectory: false,
        size: model.bytes
      });
      expect(await installedModelGroupHashes(group, [model.sha256])).toEqual([
        model.sha256
      ]);
    }
  );

  it.each(previousTextModelRevisions)(
    "repairs an unrecorded $revision with a bad checksum before completing setup",
    async ({ bytes, sha256 }) => {
      declarePreviousTextModel({ bytes, sha256 });
      const { settings, installed, model, run } = installerFixture(
        bytes,
        false
      );
      vi.mocked(hashFile).mockResolvedValue("wrong");
      const { groups } = await inspectLocalModelGroups(settings);
      expect(
        groups.find((group) => group.groupId === "local-llm")
      ).toMatchObject({
        state: "partial",
        missingItems: [model]
      });
      expect(installed["local-llm"]).toBeUndefined();
      vi.mocked(resumableDownload).mockRejectedValueOnce(new Error("offline"));
      await run("error");
      expect(settings.markLocalSetupCompleted).not.toHaveBeenCalled();
      expect(installed["local-llm"]).toBeUndefined();
      expect(hashFile).toHaveBeenCalledTimes(1);
      expect(rename).toHaveBeenCalledWith(
        model.absolutePath,
        expect.stringContaining(model.absolutePath + ".invalid-")
      );
      expect(resumableDownload).toHaveBeenCalledWith(
        model.downloadUrl,
        model.absolutePath,
        expect.any(AbortSignal),
        expect.any(Function),
        model.sha256
      );
      vi.mocked(resumableDownload).mockImplementationOnce(async () => {
        filesOnDisk.set(model.absolutePath, {
          isDirectory: false,
          size: model.bytes
        });
      });
      await run();
      expect(installed["local-llm"]).toEqual([model.sha256]);
      expect(settings.markLocalSetupCompleted).toHaveBeenCalledOnce();
    }
  );

  it.each(["current", "previous"])(
    "verifies a text model replacement when only the %s revision's size matches",
    async (revision) => {
      const previous = previousTextModelRevisions[1];
      declarePreviousTextModel(previous);
      const { model } = localLlmFixture(
        revision === "previous" ? previous.bytes : undefined
      );
      const [recorded, actual] =
        revision === "previous" ? [model, previous] : [previous, model];
      const settings = settingsWith({
        "local-llm": [recorded.sha256]
      });
      const inspect = async () =>
        (await inspectLocalModelGroups(settings)).groups.find(
          (group) => group.groupId === "local-llm"
        );
      vi.mocked(hashFile).mockResolvedValueOnce(recorded.sha256);
      expect(await inspect()).toMatchObject({
        state: "partial",
        missingItems: [model]
      });
      expect(await inspect()).toMatchObject({ state: "partial" });
      expect(hashFile).toHaveBeenCalledTimes(1);
      modified++;
      vi.mocked(hashFile).mockResolvedValueOnce(actual.sha256);
      expect(await inspect()).toMatchObject({
        state: "installed",
        missingItems: []
      });
      expect(await inspect()).toMatchObject({ state: "installed" });
      expect(hashFile).toHaveBeenCalledTimes(2);
      expect(settings.recordInstalledModelGroup).not.toHaveBeenCalled();
    }
  );

  it.each(previousTextModelRevisions)(
    "reuses a manually placed $revision on retry and pins a missing file on reinstall",
    async ({ bytes, sha256 }) => {
      declarePreviousTextModel({ bytes, sha256 });
      const { installer, installed, model, run } = installerFixture(
        bytes,
        true
      );
      vi.mocked(hashFile).mockResolvedValueOnce(sha256);
      await run();
      expect(installed["local-llm"]).toEqual([sha256]);
      await run();
      expect(installer.status().files).toEqual([]);
      expect(hashFile).toHaveBeenCalledTimes(1);
      expect(resumableDownload).not.toHaveBeenCalled();
      filesOnDisk.delete(model.absolutePath);
      vi.mocked(resumableDownload).mockImplementationOnce(
        async (_url, destination) => {
          filesOnDisk.set(destination, {
            isDirectory: false,
            size: model.bytes
          });
        }
      );
      await run();
      expect(resumableDownload).toHaveBeenCalledExactlyOnceWith(
        model.downloadUrl,
        model.absolutePath,
        expect.any(AbortSignal),
        expect.any(Function),
        model.sha256
      );
      expect(installed["local-llm"]).toEqual([model.sha256]);
    }
  );

  it("treats every group as not installed when there is no Get started engine", async () => {
    filesOnDisk.clear();
    putGroupOnDisk("minimal");

    const { isGetStartedInstall, groups } = await inspectLocalModelGroups(
      settingsWith({})
    );

    expect(isGetStartedInstall).toBe(false);
    expect(groups.map((group) => group.state)).toEqual([
      "not-installed",
      "not-installed",
      "not-installed",
      "not-installed",
      "not-installed"
    ]);
  });

  const serveRunningComfy = (
    missingFilename?: string,
    textFiles: string[] = []
  ) => {
    const items = listModelGroupItems({
      groupId: "minimal",
      selectedModelGroupVariants: {},
      localModelsRoot: LOCAL_MODELS_ROOT
    });
    const filenames = items
      .filter(
        (item) => item.kind === "model-file" && item.name !== missingFilename
      )
      .map((item) => `shared\\${item.name}`)
      .concat(textFiles);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const node = decodeURIComponent(url.split("/").at(-1)!);
        return Response.json({
          [node]: {
            input: {
              required: Object.fromEntries(
                [
                  "clip_name",
                  "key_file",
                  "unet_name",
                  "vae_name",
                  "lora_name",
                  "pdd_file",
                  "model_name"
                ].map((input) => [input, ["COMBO", { options: filenames }]])
              )
            }
          }
        });
      })
    );
    return items;
  };

  it("does not require or record a managed text model supplied by the running ComfyUI", async () => {
    declarePreviousTextModel(previousTextModelRevisions[0]);
    const { model } = localLlmFixture();
    serveRunningComfy(undefined, [model.name]);
    const { groups } = await inspectLocalModelGroups({
      ...settingsWith({}),
      getComfyEndpoint: async () => "http://127.0.0.1:8188"
    });
    const group = groups.find(
      (candidate) => candidate.groupId === "local-llm"
    )!;
    expect(group.state).toBe("installed");
    expect(hashFile).not.toHaveBeenCalled();
    vi.mocked(hashFile).mockResolvedValue("wrong");
    expect(await installedModelGroupHashes(group, [])).toEqual([]);
    filesOnDisk.delete(model.absolutePath);
    expect(await installedModelGroupHashes(group, [])).toEqual([]);
  });

  it("uses the running server even when the managed folder has no models or records", async () => {
    serveRunningComfy();
    const settings = {
      ...settingsWith({}),
      getComfyEndpoint: async () => "http://127.0.0.1:8188"
    };
    const { groups } = await inspectLocalModelGroups(settings);
    expect(groups.find((group) => group.groupId === "minimal")).toMatchObject({
      state: "installed",
      missingItems: []
    });
    expect(settings.recordInstalledModelGroup).not.toHaveBeenCalled();
  });

  it("plans only files absent from the running server and keeps the selected destination", async () => {
    const missingFilename = "minimax_h3_audio_vae_fp32.safetensors";
    const items = serveRunningComfy(missingFilename);
    const { groups } = await inspectLocalModelGroups({
      ...settingsWith({ minimal: items.map((item) => item.sha256) }),
      getComfyEndpoint: async () => "http://custom-comfy:8188"
    });
    const group = groups.find((item) => item.groupId === "minimal")!;
    expect(group.state).toBe("partial");
    expect(group.missingItems).toEqual([
      items.find((item) => item.name === missingFilename)
    ]);
    expect(group.missingItems[0].absolutePath).toContain(LOCAL_MODELS_ROOT);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("http://custom-comfy:8188/"),
      expect.anything()
    );
  });

  it("does not let managed files override missing models on the active server", async () => {
    putGroupOnDisk("minimal");
    serveRunningComfy("minimax_h3_audio_vae_fp32.safetensors");
    const { groups } = await inspectLocalModelGroups({
      ...settingsWith({}),
      getComfyEndpoint: async () => "http://127.0.0.1:8188"
    });
    expect(groups.find((group) => group.groupId === "minimal")?.state).toBe(
      "partial"
    );
  });

  it.each([
    { hasInstallRecord: true, hasEngine: true, expected: "partial" },
    { hasInstallRecord: false, hasEngine: true, expected: "not-installed" },
    { hasInstallRecord: true, hasEngine: false, expected: "not-installed" }
  ])(
    "reports Local LLM as $expected while ComfyUI runs without its file (record: $hasInstallRecord, engine: $hasEngine)",
    async ({ hasInstallRecord, hasEngine, expected }) => {
      if (!hasEngine) filesOnDisk.clear();
      serveRunningComfy(path.basename(textModelFile.targetPath));
      const { groups } = await inspectLocalModelGroups({
        ...settingsWith(
          hasInstallRecord ? { "local-llm": ["retired-gguf-sha256"] } : {}
        ),
        getComfyEndpoint: async () => "http://127.0.0.1:8188"
      });
      const group = groups.find(({ groupId }) => groupId === "local-llm")!;
      expect(group.state).toBe(expected);
      expect(group.missingItems).toEqual(group.items);
    }
  );

  it("uses running availability without a managed engine marker", async () => {
    filesOnDisk.clear();
    serveRunningComfy();
    const { isGetStartedInstall, groups } = await inspectLocalModelGroups({
      ...settingsWith({}),
      getComfyEndpoint: async () => "http://127.0.0.1:8188"
    });
    expect(isGetStartedInstall).toBe(false);
    expect(groups.find((group) => group.groupId === "minimal")?.state).toBe(
      "installed"
    );
  });

  it("falls back to the selected install when ComfyUI is offline", async () => {
    putGroupOnDisk("minimal");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));
    const { groups } = await inspectLocalModelGroups({
      ...settingsWith({}),
      getComfyEndpoint: async () => "http://127.0.0.1:8188"
    });
    expect(groups.find((group) => group.groupId === "minimal")?.state).toBe(
      "installed"
    );
  });
});
