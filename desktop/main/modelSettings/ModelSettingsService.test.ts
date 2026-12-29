import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi
} from "vitest";

import { defaultModelPreferences } from "../../shared/defaultModelPreferences";
import {
  QWEN38_TEXT_MODEL_FILES,
  type LocalModelFile
} from "../../shared/localModelManifest";
import {
  H3_BRIDGE_REQUIREMENTS_MISSING,
  MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
  MINIMAX_H3_NATIVE_ENCODER_FILENAME
} from "../../shared/minimaxH3EncoderBridge";
import { MINIMAX_H3_SPEEDUPS } from "../../shared/minimaxH3Speedups";
import type { LibrarySettings } from "../librarySettings";
import * as fileHash from "../localSetup/hashFile";

const checkLlama = vi.hoisted(() => vi.fn(async () => false));
vi.mock("./readLlamaCppPackageInstalled", () => ({
  readLlamaCppPackageInstalled: checkLlama
}));
const probe = vi.hoisted(() => vi.fn());
vi.mock("./runModelProbe", () => ({ runModelProbe: probe }));
vi.mock("../localSetup/findComfyPython", () => ({
  findComfyPython: async () => "python"
}));
vi.mock("../localSetup/probeHardware", () => ({
  probeHardware: async () => ({
    graphicsCardName: "Test GPU",
    videoMemoryLabel: "8 GB",
    systemMemoryLabel: "64 GB",
    verdict: "limited"
  })
}));

import { buildGgufTextGraph } from "../scriptProjects/buildGgufTextGraph";

import { modelSettingsMutationSchema } from "./modelSettingsSchema";
import { ModelSettingsService } from "./ModelSettingsService";
import { ModelSettingsStore } from "./ModelSettingsStore";

describe("ModelSettingsService", () => {
  let directory: string,
    root: string,
    store: ModelSettingsStore,
    service: ModelSettingsService;
  let loaders: Record<string, unknown>;
  let offline = false;
  let comfyVersion: string | undefined;
  let isPreviewAnyNodeInstalled = true;
  let isUpscaleNodeInstalled = true;
  let attentionOptions: string[] | undefined;
  const endpoint = "http://127.0.0.1:8188";
  beforeEach(async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), "model-service-"));
    root = path.join(directory, "ComfyUI");
    await mkdir(path.join(root, "models", "text_encoders"), {
      recursive: true
    });
    await writeFile(path.join(root, "main.py"), "");
    await writeFile(
      path.join(root, "models", "text_encoders", "custom.safetensors"),
      "model bytes"
    );
    store = new ModelSettingsStore(path.join(directory, "models.json"));
    const settings = {
      getComfyEndpoint: async () => endpoint,
      getScriptTextModel: async () => "qwen38-27b-w4a8",
      getSetupScriptTextModel: async () => "qwen38-27b-w4a8",
      getInferredComfyInstall: async () => null,
      getLocalModelsRoot: async () => null,
      getLibraryRoot: async () => directory,
      hasCompletedLocalSetup: async () => false
    } as unknown as LibrarySettings;
    service = new ModelSettingsService(store, settings, {
      version: "0.19.3",
      commit: "abc123",
      development: true
    });
    checkLlama.mockClear();
    loaders = {};
    offline = false;
    comfyVersion = "0.38.0";
    isPreviewAnyNodeInstalled = true;
    isUpscaleNodeInstalled = true;
    attentionOptions = undefined;
    probe.mockReset().mockResolvedValue({
      status: "success",
      message: "Matched shapes",
      details: { comparedTensors: 42 }
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (value: string) => {
        if (offline) throw Error("Offline");
        const route = new URL(value).pathname;
        const body =
          route === "/system_stats"
            ? {
                system: {
                  comfyui_version: comfyVersion,
                  python_version: "3.12.0",
                  argv: [path.join(root, "main.py")]
                },
                devices: [
                  {
                    name: "Test GPU",
                    vram_total: 32 * 1024 ** 3,
                    vram_free: 1024 ** 3
                  }
                ]
              }
            : route === "/experiment/models"
              ? [
                  {
                    name: "text_encoders",
                    folders: [path.join(root, "models", "text_encoders")]
                  }
                ]
              : route === "/object_info"
                ? {
                    TextGenerate: {},
                    ...(attentionOptions && {
                      ModelAttentionBackend: {
                        input: { required: { attention: [attentionOptions] } }
                      }
                    }),
                    ...(isUpscaleNodeInstalled
                      ? { LtxTiledSamplerPatch: {} }
                      : {}),
                    ...(isPreviewAnyNodeInstalled ? { PreviewAny: {} } : {}),
                    CLIPLoader: {
                      input: { optional: { device: [["default", "cpu"]] } }
                    },
                    VAEDecodeTiled: {},
                    ...loaders
                  }
                : route === "/queue"
                  ? { queue_running: [], queue_pending: [] }
                  : [];
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      })
    );
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    await rm(directory, { recursive: true, force: true });
  });
  it.each([
    {
      options: ["pytorch attention", "comfy kitchen attention"],
      expected: "comfy kitchen attention"
    },
    { options: ["pytorch attention"], expected: "pytorch attention" },
    { options: undefined, expected: undefined }
  ])(
    "selects the supported MiniMax backend for $options",
    async ({ options, expected }) => {
      attentionOptions = options;
      const graph = {
        loader: {
          class_type: "UNETLoader",
          inputs: {
            unet_name: "minimax_h3_ref2va_pruned_int8_convrot.safetensors",
            weight_dtype: "default"
          }
        },
        chunk: {
          class_type: "MiniMaxChunkFeedForward",
          inputs: { model: ["loader", 0], chunks: 4, seq_threshold: 4096 }
        },
        shift: {
          class_type: "MiniMaxH3SigmaShift",
          inputs: { model: ["chunk", 0] }
        }
      };
      const prepared = await service.prepare(endpoint, graph);
      if (!expected) {
        expect(prepared).toEqual(graph);
        return;
      }
      expect(prepared["shift-attention"]).toEqual({
        class_type: "ModelAttentionBackend",
        inputs: { model: ["chunk", 0], attention: expected }
      });
      expect(prepared.shift.inputs.model).toEqual(["shift-attention", 0]);
      expect(prepared.chunk).toEqual(graph.chunk);
    }
  );
  it("uses nested files across components and forwards the exact loader paths to ComfyUI", async () => {
    const snapshot = await service.inspect({ model: "minimax" });
    const graph: Record<
      string,
      { class_type: string; inputs: Record<string, string> }
    > = {};
    for (const component of snapshot.components) {
      const { loader, input, category, role, filename } = component;
      const subfolder = path.join(root, "models", category, "studio", "v1");
      await mkdir(subfolder, { recursive: true });
      await writeFile(path.join(subfolder, filename), "model");
      const names = snapshot.components
        .filter((other) => other.loader === loader && other.input === input)
        .map((other) => "studio\\v1\\" + other.filename);
      loaders[loader] = { input: { required: { [input]: [names] } } };
      graph[role] = { class_type: loader, inputs: { [input]: filename } };
    }
    loaders.PlatosKeyPatchCLIP = {
      input: {
        required: { key_file: [[MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME]] }
      }
    };
    const nested = await service.inspect({ model: "minimax" });
    const prepared = await service.prepare(endpoint, graph);
    for (const component of nested.components) {
      const installed = "studio\\v1\\" + component.filename;
      expect(component).toMatchObject({
        status: "installed",
        selectedFile: installed,
        recommendedFile: { filename: installed, isInstalled: true }
      });
      expect(
        component.choices.filter(
          (choice) =>
            choice.filename.replaceAll("\\", "/") ===
            installed.replaceAll("\\", "/")
        )
      ).toHaveLength(1);
      expect(prepared[component.role].inputs[component.input]).toBe(installed);
    }
  });

  it("routes a newly selected renamed accelerator through the PDD loader", async () => {
    const filename = "custom/adapter.safetensors";
    const file = path.join(root, "models", "pdd_acc", filename);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, "accelerator");
    loaders.MiniMaxH3PDDAccApply = {
      input: { required: { pdd_file: [[filename]] } }
    };
    const snapshot = await service.inspect({ model: "minimax" });
    const component = snapshot.components.find((c) => c.role === "lora")!;
    expect(
      component.choices.find((choice) => choice.filename === filename)
    ).toMatchObject({
      loader: "MiniMaxH3PDDAccApply",
      path: file,
      isInstalled: true
    });
    await service.check({
      model: "minimax",
      action: "load",
      role: "lora",
      filename
    });
    expect(probe).toHaveBeenCalledWith(
      "python",
      expect.objectContaining({
        loader: "MiniMaxH3PDDAccApply",
        inputs: expect.objectContaining({ pdd_file: filename })
      })
    );
    const preferences = defaultModelPreferences("int8");
    preferences.bindings["int8:lora"] = filename;
    await service.save({ model: "minimax", preferences, memoryPolicy: "auto" });
    expect(await service.miniMaxSpeedupBinding(endpoint)).toEqual({
      filename,
      preset: "pdd_acc_8_step"
    });
  });

  it.each(["pdd_acc_8_step", "minimax_turbo_4_step"] as const)(
    "rejects a bad hash for nested %s",
    async (preset) => {
      const filename = "old/" + MINIMAX_H3_SPEEDUPS[preset].filename;
      const file = path.join(
        root,
        "models",
        preset === "pdd_acc_8_step" ? "pdd_acc" : "loras",
        filename
      );
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, "wrong bytes");
      const result = await service.check({
        model: "minimax",
        action: "hash",
        role: "lora",
        filename
      });
      expect(result.status).toBe("mismatch");
    }
  );

  it("retains a renamed accelerator's loader and path after migrating and saving", async () => {
    const filename = "custom-pdd.safetensors";
    const preferences = defaultModelPreferences("int8");
    preferences.bindings["int8:accelerator"] = filename;
    await mkdir(path.join(root, "models", "pdd_acc"));
    const file = path.join(root, "models", "pdd_acc", filename);
    await writeFile(file, "accelerator");
    await store.update(endpoint, (current) => ({
      ...current,
      settings: { models: { minimax: preferences }, memoryPolicy: "auto" }
    }));
    const snapshot = await service.inspect({ model: "minimax", endpoint });
    expect(
      snapshot.components.find((component) => component.role === "lora")
    ).toMatchObject({
      selectedFile: filename,
      path: file,
      loader: "MiniMaxH3PDDAccApply",
      input: "pdd_file"
    });
    await service.save({
      model: "minimax",
      endpoint,
      preferences: snapshot.settings.models.minimax!,
      memoryPolicy: "auto"
    });
    expect(await service.miniMaxSpeedupBinding(endpoint)).toEqual({
      filename,
      preset: "pdd_acc_8_step"
    });
  });

  it("resolves a validated custom text file even when the recommended file is absent", async () => {
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.components[0].status).toBe("missing");
    expect(
      (
        await service.check({
          model: "text",
          action: "compatibility",
          filename: "custom.safetensors"
        })
      ).status
    ).toBe("success");
    const preferences = defaultModelPreferences("qwen38-27b-w4a8");
    preferences.bindings = { "qwen38-27b-w4a8:main": "custom.safetensors" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    const prepared = await service.prepare(endpoint, {
      loader: {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "qwen3.8_27b_w4a8.safetensors",
          type: "stable_diffusion"
        }
      }
    });
    expect(prepared.loader.inputs).toEqual({
      clip_name: "custom.safetensors",
      type: "stable_diffusion"
    });
  });
  it("accepts the previous and current hashes while recommending only the pinned download", async () => {
    const variant = "qwen38-27b-w4a8";
    const current: LocalModelFile = QWEN38_TEXT_MODEL_FILES[variant];
    const previousVersion = {
      url: "https://example.test/previous.safetensors",
      bytes: 1,
      sha256: "previous-sha256"
    };
    current.previousVersion = previousVersion;
    onTestFinished(() => {
      delete current.previousVersion;
    });
    const filename = path.basename(current.targetPath);
    await store.update(endpoint, () => ({
      settings: {
        models: { text: defaultModelPreferences(variant) },
        memoryPolicy: "auto"
      }
    }));
    const request = { model: "text", action: "hash", filename } as const;
    const missing = await service.inspect(request);
    expect(missing.components[0].recommendedFile).toMatchObject({
      isInstalled: false,
      setupDownloadName: filename,
      sourceUrl: current.url
    });
    await writeFile(path.join(root, current.targetPath), "model");
    const hash = vi.spyOn(fileHash, "hashFile");
    for (const revision of [previousVersion, current]) {
      hash.mockResolvedValueOnce(revision.sha256!);
      expect((await service.check(request)).status).toBe("success");
      const [component] = (await service.inspect(request)).components;
      const metadata = {
        actualSha256: revision.sha256,
        expectedSha256: revision.sha256,
        sourceUrl: revision.url
      };
      expect(component).toMatchObject(metadata);
      expect(
        component.choices.find((choice) => choice.filename === filename)
      ).toMatchObject(metadata);
      expect(component.recommendedFile.sourceUrl).toBe(current.url);
    }
    hash.mockResolvedValueOnce("wrong");
    expect((await service.check(request)).status).toBe("mismatch");
  });
  it("does not accept a file hash as proof of tensor compatibility", async () => {
    await service.check({
      model: "text",
      action: "hash",
      filename: "custom.safetensors"
    });
    const preferences = defaultModelPreferences("qwen38-27b-w4a8");
    preferences.bindings = { "qwen38-27b-w4a8:main": "custom.safetensors" };
    await expect(
      service.save({ model: "text", preferences, memoryPolicy: "auto" })
    ).rejects.toThrow("Check the candidate");
  });
  it("requires a new compatibility check after a candidate changes", async () => {
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.safetensors"
    });
    await writeFile(
      path.join(root, "models", "text_encoders", "custom.safetensors"),
      "different model contents"
    );
    const preferences = defaultModelPreferences("qwen38-27b-w4a8");
    preferences.bindings = { "qwen38-27b-w4a8:main": "custom.safetensors" };
    await expect(
      service.save({ model: "text", preferences, memoryPolicy: "auto" })
    ).rejects.toThrow("changed after");
  });
  it("retains the successful version for an offline endpoint without copying it to another URL", async () => {
    comfyVersion = "0.3.75";
    await service.inspect({ model: "text" });
    offline = true;
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.available).toBe(false);
    expect((await store.endpoint(endpoint)).host).toMatchObject({
      version: "0.3.75"
    });
    await service.inspect({
      model: "text",
      endpoint: "http://other-host:8188"
    });
    expect(
      (await store.endpoint("http://other-host:8188")).host
    ).toBeUndefined();
  });
  it("refreshes the inventory once when ComfyUI comes online after an offline startup refresh", async () => {
    offline = true;
    await service.refresh(endpoint);
    loaders = {};
    offline = false;
    const fetchMock = vi.mocked(fetch);
    const countObjectInfoRequests = () =>
      fetchMock.mock.calls.filter(
        ([url]) =>
          typeof url === "string" && new URL(url).pathname === "/object_info"
      ).length;
    const objectInfoRequestsBeforeReconnect = countObjectInfoRequests();
    await service.refreshHostIfLastSeenOffline(endpoint);
    await service.refreshHostIfLastSeenOffline(endpoint);
    expect(countObjectInfoRequests() - objectInfoRequestsBeforeReconnect).toBe(
      1
    );
    expect((await store.endpoint(endpoint)).host?.files.text_encoders).toEqual(
      expect.arrayContaining(["custom.safetensors"])
    );
  });
  it("records actual workflow GPU failures without classifying generic failures as OOM", async () => {
    await service.recordFailure(endpoint, "Failed to load model from file", {
      a: {
        class_type: "CLIPLoader",
        inputs: { clip_name: "qwen3.8_27b_w4a8.safetensors" }
      }
    });
    expect(
      (await store.endpoint(endpoint)).problems?.["text:comfy"].details?.kind
    ).toBe("load-failure");
    await service.recordFailure(endpoint, "CUDA out of memory", {
      a: {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "minimax_h3_ref2va_pruned_int8_convrot.safetensors"
        }
      }
    });
    expect(
      (await store.endpoint(endpoint)).problems?.minimax.details?.kind
    ).toBe("gpu-memory");
  });
  it("surfaces a newer render failure after a successful component check", async () => {
    const key = "text:qwen38-27b-w4a8:main:qwen3.8_27b_w4a8.safetensors";
    await store.recordProblem(endpoint, key, {
      status: "success",
      message: "Loaded"
    });
    await service.recordFailure(endpoint, "CUDA out of memory", {
      text: {
        class_type: "CLIPLoader",
        inputs: { clip_name: "qwen3.8_27b_w4a8.safetensors" }
      }
    });
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.modelProblem).toMatchObject({
      status: "error",
      message: "CUDA out of memory"
    });
    expect(snapshot.components[0].problem?.status).toBe("success");
    await store.recordProblem(endpoint, key, {
      status: "success",
      message: "Checked again"
    });
    expect((await service.inspect({ model: "text" })).modelProblem).toBeNull();
  });
  it("keeps a failed speedup probe on its file and rechecks that binding in place", async () => {
    const request = {
      model: "minimax",
      role: "lora",
      action: "compatibility"
    } as const;
    const speedup = (await service.inspect(request)).components.find(
      ({ role }) => role === "lora"
    )!;
    const folder = path.join(root, "models", speedup.category);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, speedup.selectedFile), "lora bytes");
    probe.mockRejectedValueOnce(new Error("Probe timed out"));
    expect((await service.check(request)).status).toBe("error");
    const snapshot = await service.inspect(request);
    expect(snapshot.modelProblem).toBeNull();
    expect(
      snapshot.components
        .filter(({ problem }) => problem?.status === "error")
        .map(({ role }) => role)
    ).toEqual(["lora"]);

    // An older desktop would have duplicated a failed load under the model key.
    await store.recordProblem(endpoint, "minimax", {
      status: "error",
      message: "Old load error",
      details: { action: "load" }
    });
    expect((await service.check(request)).status).toBe("success");
    const checked = await service.inspect(request);
    expect(checked.modelProblem).toBeNull();
    expect(
      checked.components.every(
        ({ problem }) => !problem || problem.status === "success"
      )
    ).toBe(true);
  });
  it("keeps a load failure with the old LoRA when switching speedups", async () => {
    const request = { model: "minimax", role: "lora" } as const;
    const initial = await service.inspect(request);
    const lora = initial.components.find(({ role }) => role === "lora")!;
    const folder = path.join(root, "models", lora.category);
    const replacement = MINIMAX_H3_SPEEDUPS.pika_flex_2_step.filename;
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, lora.selectedFile), "original");
    await writeFile(path.join(folder, replacement), "replacement");
    probe.mockResolvedValueOnce({ status: "mismatch", message: "Wrong LoRA" });
    await service.check({ ...request, action: "load" });
    await service.check({ ...request, action: "compatibility" });
    const failed = await service.inspect(request);
    expect(
      failed.components.find(({ role }) => role === "lora")?.problem?.status
    ).toBe("mismatch");
    await service.check({
      ...request,
      action: "compatibility",
      filename: replacement
    });
    const preferences = defaultModelPreferences(initial.variant);
    preferences.bindings[`${initial.variant}:lora`] = replacement;
    const saved = await service.save({
      model: request.model,
      preferences,
      memoryPolicy: "auto"
    });
    expect(saved.modelProblem).toBeNull();
    expect(saved.components.find(({ role }) => role === "lora")).toMatchObject({
      selectedFile: replacement,
      problem: { status: "success" }
    });
    expect(
      saved.components
        .filter(({ role }) => role !== "lora")
        .every(({ problem }) => problem === null)
    ).toBe(true);
  });
  it("does not let a successful runtime check clear an unresolved component error", async () => {
    const key = "text:qwen38-27b-w4a8:main:qwen3.8_27b_w4a8.safetensors";
    await store.recordProblem(endpoint, key, {
      status: "mismatch",
      message: "Wrong model"
    });
    await store.recordProblem(endpoint, "text:comfy", {
      status: "success",
      message: "Runtime ready"
    });
    expect(
      (await service.inspect({ model: "text" })).components[0].problem?.status
    ).toBe("mismatch");
  });
  it("keeps a failed load test visible after a later compatibility pass", async () => {
    probe.mockImplementation(
      async (_python: string, request: { action: string }) =>
        request.action === "load"
          ? { status: "error", message: "Model probe exited 1" }
          : { status: "success", message: "Matched shapes" }
    );
    await service.check({
      model: "text",
      action: "load",
      filename: "custom.safetensors"
    });
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.safetensors"
    });
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find(
      (choice) => choice.filename === "custom.safetensors"
    );
    expect(custom).toMatchObject({
      hasPassedModelCheck: false,
      formatCheckOutcome: "passed",
      loadTestOutcome: "failed"
    });
    const preferences = defaultModelPreferences("qwen38-27b-w4a8");
    preferences.bindings = { "qwen38-27b-w4a8:main": "custom.safetensors" };
    await expect(
      service.save({ model: "text", preferences, memoryPolicy: "auto" })
    ).rejects.toThrow("failed its last load test");
  });
  it("accepts a file whose load test passed when the header check is inconclusive", async () => {
    probe.mockImplementation(
      async (_python: string, request: { action: string }) =>
        request.action === "load"
          ? { status: "success", message: "Loaded" }
          : { status: "unknown", message: "No comparable reference" }
    );
    await service.check({
      model: "text",
      action: "load",
      filename: "custom.safetensors"
    });
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.safetensors"
    });
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find(
      (choice) => choice.filename === "custom.safetensors"
    );
    expect(custom).toMatchObject({
      hasPassedModelCheck: true,
      formatCheckOutcome: "inconclusive",
      loadTestOutcome: "passed"
    });
    const preferences = defaultModelPreferences("qwen38-27b-w4a8");
    preferences.bindings = { "qwen38-27b-w4a8:main": "custom.safetensors" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    expect(
      (await service.inspect({ model: "text" })).components[0].selectedFile
    ).toBe("custom.safetensors");
  });
  it("replaces a passed load test with a load test that throws", async () => {
    probe.mockResolvedValue({ status: "success", message: "Loaded" });
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.safetensors"
    });
    await service.check({
      model: "text",
      action: "load",
      filename: "custom.safetensors"
    });
    probe.mockRejectedValue(new Error("Model probe timed out"));
    const failedLoadTest = await service.check({
      model: "text",
      action: "load",
      filename: "custom.safetensors"
    });
    expect(failedLoadTest.message).toBe("Model probe timed out");
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find(
      (choice) => choice.filename === "custom.safetensors"
    );
    expect(custom).toMatchObject({
      hasPassedModelCheck: false,
      formatCheckOutcome: "passed",
      loadTestOutcome: "failed"
    });
    await writeFile(
      path.join(root, "models", "text_encoders", "custom.safetensors"),
      "replaced model file"
    );
    const replaced = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find(
      (choice) => choice.filename === "custom.safetensors"
    );
    expect(replaced).toMatchObject({
      formatCheckOutcome: "untested",
      loadTestOutcome: "untested"
    });
  });
  it("keeps a candidate's header mismatch off the model in use", async () => {
    probe.mockResolvedValue({
      status: "mismatch",
      message: "Tensor shape mismatch"
    });
    await service.check({
      model: "text",
      action: "load",
      filename: "custom.safetensors"
    });
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.components[0].problem).toBeNull();
    expect(
      snapshot.components[0].choices.find(
        (choice) => choice.filename === "custom.safetensors"
      )?.loadTestOutcome
    ).toBe("failed");
  });
  it("keeps a passed compatibility check after the file is hashed", async () => {
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.safetensors"
    });
    const preferences = defaultModelPreferences("qwen38-27b-w4a8");
    preferences.bindings = { "qwen38-27b-w4a8:main": "custom.safetensors" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    await service.check({
      model: "text",
      action: "hash",
      filename: "custom.safetensors"
    });
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find(
      (choice) => choice.filename === "custom.safetensors"
    );
    expect(custom?.hasPassedModelCheck).toBe(true);
    expect(custom?.latestFileCheck).toMatchObject({
      kind: "hash",
      outcome: "passed"
    });
  });
  it.each(["qwen38-27b-q3", "qwen38-27b-q5"])(
    "requires the llama.cpp runtime and the pinned node pack only for %s",
    async (variant) => {
      const changeVariant = (id: string) =>
        service.save({
          model: "text",
          preferences: defaultModelPreferences(id),
          memoryPolicy: "auto"
        });
      const legacy = await changeVariant(variant);
      expect(checkLlama).toHaveBeenCalledWith("python");
      expect(legacy.isLlamaCppPackageInstalled).toBe(false);
      expect(legacy.missingWorkflowNodes).toContainEqual(
        expect.objectContaining({
          name: "SimpleQwenVLggufV2",
          installKind: "node",
          downloadSha256: expect.any(String)
        })
      );
      expect(legacy.components[0].recommendedFile.filename).toMatch(/.gguf$/);
      loaders = { SimpleQwenVLggufV2: {}, PrimitiveStringMultiline: {} };
      expect(
        await service.check({ model: "text", action: "runtime" })
      ).toMatchObject({
        status: "error",
        message: expect.stringContaining("llama-cpp-python")
      });
      const native = await changeVariant("qwen38-27b-w4a8");
      checkLlama.mockClear();
      expect(native.missingWorkflowNodes).toEqual([]);
      expect(native.modelProblem).toBeNull();
      expect(
        (await service.check({ model: "text", action: "runtime" })).status
      ).toBe("success");
      expect(checkLlama).not.toHaveBeenCalled();
    }
  );
  it("lists only safetensors files for the ComfyUI text model", async () => {
    await writeFile(
      path.join(root, "models", "text_encoders", "old-llama-model.gguf"),
      "model bytes"
    );
    const filenames = (
      await service.inspect({ model: "text" })
    ).components[0].choices.map((choice) => choice.filename);
    expect(filenames).toContain("custom.safetensors");
    expect(filenames).not.toContain("old-llama-model.gguf");
  });
  it("preserves the saved Q5 variant and custom GGUF binding", async () => {
    const retired = defaultModelPreferences("qwen38-27b-q5");
    retired.bindings = { "qwen38-27b-q5:main": "old-llama-model.gguf" };
    await store.update(endpoint, () => ({
      settings: { models: { text: retired }, memoryPolicy: "auto" }
    }));
    await store.recordProblem(endpoint, "text", {
      status: "error",
      message: "llama.cpp failed to load"
    });
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.settings.models.text).toMatchObject({
      variant: "qwen38-27b-q5",
      bindings: retired.bindings
    });
    expect(snapshot.components[0].selectedFile).toBe("old-llama-model.gguf");
    expect(snapshot.modelProblem).toBeNull();
  });
  it.each(["qwen38-27b-q3", "qwen38-27b-q5"] as const)(
    "keeps %s settings across a save, a load check and generation",
    async (variant) => {
      const preferences = defaultModelPreferences(variant);
      const filename = "tuned.gguf";
      preferences.bindings[variant + ":main"] = filename;
      preferences.text = {
        mode: "custom",
        gpuLayers: 9,
        context: 8192,
        batch: 256,
        offloadCache: false,
        memoryMap: true
      };
      await writeFile(
        path.join(root, "models", "text_encoders", filename),
        "model"
      );
      loaders = { SimpleQwenVLggufV2: {}, PrimitiveStringMultiline: {} };
      await store.update(endpoint, () => ({
        settings: { models: { text: preferences }, memoryPolicy: "auto" }
      }));
      const { settings } = await service.inspect({ model: "text" });
      expect(settings.models.text).toEqual(preferences);
      await service.save(
        modelSettingsMutationSchema.parse({
          model: "text",
          preferences: settings.models.text,
          memoryPolicy: "auto"
        })
      );
      const configured = await service.configuredGguf(endpoint);
      expect(configured.options).toEqual({
        layers: 9,
        context: 8192,
        batch: 256,
        offloadCache: false,
        memoryMap: true
      });
      expect(
        await service.check({ model: "text", action: "load" })
      ).toMatchObject({ status: "success" });
      expect(probe).toHaveBeenLastCalledWith(
        "python",
        expect.objectContaining({ action: "load", options: configured.options })
      );
      const graph = buildGgufTextGraph({
        modelPath: configured.path!,
        options: configured.options,
        prompt: "script",
        maxTokens: 16000,
        mode: "direct_clean"
      });
      expect(JSON.parse(String(graph["1"].inputs.value))).toMatchObject({
        n_gpu_layers: 9,
        n_ctx: 8192,
        n_batch: 256,
        n_ubatch: 256,
        offload_kqv: false,
        use_mmap: true,
        max_tokens: 4096
      });
    }
  );
  it.each(["cpu", "all", "custom"] as const)(
    "uses saved GGUF %s mode during installation and load without changing the native device",
    async (mode) => {
      const legacy = defaultModelPreferences("qwen38-27b-q5");
      legacy.text = {
        mode,
        context: 32768,
        batch: 2048,
        gpuLayers: 11,
        offloadCache: true,
        memoryMap: true
      };
      await store.update(endpoint, () => ({
        settings: { models: { text: legacy }, memoryPolicy: "auto" }
      }));
      expect(await service.allowsCpuTextInstall()).toBe(mode === "cpu");
      const { options } = await service.configuredGguf(endpoint);
      expect(options.layers).toBe(
        mode === "cpu" ? 0 : mode === "all" ? -1 : 11
      );
      expect(options.offloadCache).toBe(mode !== "cpu");
      const native = await service.save({
        model: "text",
        preferences: { ...legacy, variant: "qwen38-27b-w4a8" },
        memoryPolicy: "auto"
      });
      expect(native.settings.models.text?.encoderDevice).toBe("default");
      expect(native.isLlamaCppPackageInstalled).toBeUndefined();
    }
  );
  it("completes partially stored CPU preferences before validating a settings save", async () => {
    const text = defaultModelPreferences("qwen38-27b-q5");
    await writeFile(
      path.join(directory, "models.json"),
      JSON.stringify({
        endpoints: {
          [endpoint]: {
            settings: {
              memoryPolicy: "auto",
              models: { text: { ...text, text: { mode: "cpu" } } }
            }
          }
        }
      })
    );
    expect(await service.allowsCpuTextInstall()).toBe(true);
    const snapshot = await service.inspect({ model: "text" });
    const saved = await service.save(
      modelSettingsMutationSchema.parse({
        model: "text",
        preferences: snapshot.settings.models.text,
        memoryPolicy: "auto"
      })
    );
    expect(saved.settings.models.text?.text?.mode).toBe("cpu");
  });
  it("retains CPU-only settings saved with the encoder device", async () => {
    const text = defaultModelPreferences("qwen38-27b-q3");
    text.encoderDevice = "cpu";
    await store.update(endpoint, () => ({
      settings: { models: { text }, memoryPolicy: "auto" }
    }));
    expect(await service.allowsCpuTextInstall()).toBe(true);
    expect((await service.configuredGguf(endpoint)).options.layers).toBe(0);
  });
  it.each([
    { model: "text", encoderDevice: "cpu", expected: "success" },
    { model: "text", encoderDevice: "default", expected: "error" },
    { model: "minimax", encoderDevice: "cpu", expected: "error" }
  ] as const)(
    "reports $expected for a CPU-only PyTorch when $model uses the $encoderDevice device",
    async ({ model, encoderDevice, expected }) => {
      const { missingWorkflowNodes } = await service.inspect({ model });
      loaders = Object.fromEntries(
        missingWorkflowNodes.map((node) => [node.name, {}])
      );
      await store.update(endpoint, () => ({
        settings: {
          models: {
            [model]: {
              ...defaultModelPreferences(model === "text" ? "auto" : "int8"),
              encoderDevice
            }
          },
          memoryPolicy: "auto"
        }
      }));
      probe.mockResolvedValue({
        status: "success",
        message: "Runtime",
        details: { cudaDriverVersion: 12040, torchGpu: false }
      });
      const runtimeCheck = await service.check({ model, action: "runtime" });
      expect(runtimeCheck.status).toBe(expected);
      if (expected === "error")
        expect(runtimeCheck.message).toContain("CPU backend");
    }
  );
  it("blocks an old host but drops its old version after reconnecting to a host without version data", async () => {
    comfyVersion = "0.37.9";
    const request = { model: "text", action: "runtime" } as const;
    expect(await service.check(request)).toMatchObject({
      status: "error",
      message: expect.stringContaining("0.38.0")
    });
    expect(probe).not.toHaveBeenCalled();
    comfyVersion = undefined;
    probe.mockResolvedValue({ status: "success", message: "Runtime" });
    expect((await service.check(request)).status).toBe("success");
  });
  it("reports a PyTorch import failure even when the text model uses the CPU", async () => {
    const text = defaultModelPreferences("auto");
    text.encoderDevice = "cpu";
    await store.update(endpoint, () => ({
      settings: { models: { text }, memoryPolicy: "auto" }
    }));
    probe.mockResolvedValue({
      status: "success",
      details: { torchError: "No module named 'torch'" }
    });
    expect(
      await service.check({ model: "text", action: "runtime" })
    ).toMatchObject({
      status: "error",
      message: expect.stringContaining("No module named 'torch'")
    });
  });
  it("lists the node pack a model needs when its loader is missing on the host", async () => {
    const snapshot = await service.inspect({ model: "qwen-image" });
    const missingLoader = snapshot.missingWorkflowNodes.find(
      (node) => node.name === "UnetLoaderGGUF"
    );
    expect(missingLoader).toMatchObject({
      installKind: "node",
      url: "https://github.com/city96/ComfyUI-GGUF"
    });
    expect(missingLoader?.downloadUrl).toBeTruthy();
    loaders = { UnetLoaderGGUF: { input: { required: {} } } };
    await service.refresh(endpoint);
    expect(
      (await service.inspect({ model: "qwen-image" })).missingWorkflowNodes.map(
        (node) => node.name
      )
    ).not.toContain("UnetLoaderGGUF");
  });
  it("offers the pinned MagoNodes install for LTX and clears it once ComfyUI reports the sampler", async () => {
    isUpscaleNodeInstalled = false;
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.missingWorkflowNodes).toEqual([]);
    expect(snapshot.missingUpscaleNodes).toEqual([
      expect.objectContaining({
        name: "LtxTiledSamplerPatch",
        url: "https://github.com/MagoStudio/ComfyUI-MagoNodes",
        installKind: "node",
        downloadUrl: expect.stringContaining("ComfyUI-MagoNodes/archive/"),
        downloadSha256: expect.stringMatching(/^[a-f0-9]{64}$/)
      })
    ]);
    offline = true;
    expect(
      (await service.inspect({ model: "text" })).missingUpscaleNodes
    ).toEqual([]);
    loaders = {};
    offline = false;
    isUpscaleNodeInstalled = true;
    expect(
      (await service.inspect({ model: "text" })).missingUpscaleNodes
    ).toEqual([]);
  });
  it("reports a workflow node the text model needs besides its loader", async () => {
    isPreviewAnyNodeInstalled = false;
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.loadersAvailable).toBe(true);
    expect(snapshot.missingWorkflowNodes).toEqual([
      expect.objectContaining({ name: "PreviewAny", installKind: "core" })
    ]);
    const runtimeCheck = await service.check({
      model: "text",
      action: "runtime"
    });
    expect(runtimeCheck.status).toBe("error");
    expect(runtimeCheck.message).toContain("PreviewAny");
  });
  describe("MiniMax H3 encoder bridge", () => {
    const encoderRequest = { model: "minimax", role: "encoder" } as const;
    const inspectEncoder = async () => {
      const snapshot = await service.inspect(encoderRequest);
      const encoder = snapshot.components.find(
        ({ role }) => role === "encoder"
      )!;
      const bridgedChoice = encoder.choices.find(
        ({ filename }) => filename === MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      )!;
      return { snapshot, encoder, bridgedChoice };
    };
    const writeModelFile = async (category: string, filename: string) => {
      const folder = path.join(root, "models", category);
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, filename), "model bytes");
    };

    it("keeps an existing native encoder after a late bridge install until the user picks W4A8", async () => {
      const encoders = [MINIMAX_H3_NATIVE_ENCODER_FILENAME];
      loaders = {
        CLIPLoader: { input: { required: { clip_name: [encoders] } } }
      };
      const { encoder } = await inspectEncoder();
      expect(encoder.selectedFile).toBe(MINIMAX_H3_NATIVE_ENCODER_FILENAME);
      expect(encoder.recommendedFile.filename).toBe(
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
      const chooseRecommendation = () =>
        service.save({
          model: "minimax",
          memoryPolicy: "auto",
          preferences: defaultModelPreferences("int8")
        });
      await expect(chooseRecommendation()).rejects.toThrow(
        H3_BRIDGE_REQUIREMENTS_MISSING
      );
      encoders.push(MINIMAX_H3_BRIDGED_ENCODER_FILENAME);
      loaders.PlatosKeyPatchCLIP = {
        input: {
          required: { key_file: [[MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME]] }
        }
      };
      expect((await inspectEncoder()).encoder.selectedFile).toBe(
        MINIMAX_H3_NATIVE_ENCODER_FILENAME
      );
      await chooseRecommendation();
      const pack = loaders.PlatosKeyPatchCLIP;
      delete loaders.PlatosKeyPatchCLIP;
      const duringOutage = await inspectEncoder();
      expect(duringOutage.encoder.selectedFile).toBe(
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
      expect(
        duringOutage.snapshot.missingWorkflowNodes.map((node) => node.name)
      ).toContain("PlatosKeyPatchCLIP");
      loaders.PlatosKeyPatchCLIP = pack;
      expect((await inspectEncoder()).encoder.selectedFile).toBe(
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
    });

    it("allows only the native encoder advertised by a remote CLIPLoader without a local probe", async () => {
      const remote = "http://remote.test:8188";
      const native = "shared/" + MINIMAX_H3_NATIVE_ENCODER_FILENAME;
      const custom = "custom.safetensors";
      loaders = {
        CLIPLoader: {
          input: {
            required: {
              clip_name: [[MINIMAX_H3_BRIDGED_ENCODER_FILENAME, native, custom]]
            }
          }
        },
        PlatosKeyPatchCLIP: {
          input: {
            required: {
              key_file: [[MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME]]
            }
          }
        }
      };
      const save = (filename: string) =>
        service.save({
          model: "minimax",
          endpoint: remote,
          memoryPolicy: "auto",
          preferences: {
            ...defaultModelPreferences("int8"),
            bindings: { "int8:encoder": filename }
          }
        });
      await expect(save(custom)).rejects.toThrow("Check the candidate");
      await expect(save(MINIMAX_H3_NATIVE_ENCODER_FILENAME)).rejects.toThrow(
        "Check the candidate"
      );
      const snapshot = await save(native);
      expect(snapshot.python).toBeNull();
      expect(
        snapshot.components.find((component) => component.role === "encoder")
          ?.selectedFile
      ).toBe(native);
      expect(probe).not.toHaveBeenCalled();
    });

    it("offers the bridged encoder with its missing file, node and adapter", async () => {
      const { encoder, bridgedChoice } = await inspectEncoder();
      expect(encoder.selectedFile).toBe(MINIMAX_H3_BRIDGED_ENCODER_FILENAME);
      expect(encoder.recommendedFile.filename).toBe(
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
      expect(bridgedChoice).toMatchObject({
        isInstalled: false,
        sourceUrl: QWEN38_TEXT_MODEL_FILES["qwen38-27b-w4a8"].url,
        missingNodes: [{ name: "PlatosKeyPatchCLIP", installKind: "node" }],
        encoderBridgeAdapter: {
          filename: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
          isInstalled: false
        }
      });
      const text = await service.inspect({ model: "text" });
      expect(
        text.components[0].choices.some((choice) => choice.encoderBridgeAdapter)
      ).toBe(false);
    });

    it("checks the bridged encoder as Qwen 27B and reports a missing adapter until it is installed", async () => {
      loaders = { PlatosKeyPatchCLIP: {} };
      await writeModelFile(
        "text_encoders",
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
      const check = await service.check({
        ...encoderRequest,
        action: "compatibility",
        filename: MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      });
      expect(check.status).toBe("success");
      expect(probe).toHaveBeenLastCalledWith(
        "python",
        expect.objectContaining({ model: "text", role: "main" }),
        expect.anything()
      );
      const preferences = defaultModelPreferences("int8");
      preferences.bindings["int8:encoder"] =
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME;
      const saveBridgedEncoder = () =>
        service.save({
          model: "minimax",
          preferences,
          memoryPolicy: "auto"
        });
      await expect(saveBridgedEncoder()).rejects.toThrow(
        H3_BRIDGE_REQUIREMENTS_MISSING
      );
      await writeModelFile(
        "clip_projections",
        MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
      );
      loaders = {};
      await expect(saveBridgedEncoder()).rejects.toThrow(
        H3_BRIDGE_REQUIREMENTS_MISSING
      );
      const advertisedAdapters: string[] = [];
      loaders = {
        PlatosKeyPatchCLIP: {
          input: { required: { key_file: [advertisedAdapters] } }
        }
      };
      await expect(saveBridgedEncoder()).rejects.toThrow(
        H3_BRIDGE_REQUIREMENTS_MISSING
      );
      advertisedAdapters.push(MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME);
      await saveBridgedEncoder();
      const adapterPath = path.join(
        root,
        "models",
        "clip_projections",
        MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
      );
      await rm(adapterPath);
      advertisedAdapters.pop();
      expect((await inspectEncoder()).encoder.status).toBe("missing");
      await writeModelFile(
        "clip_projections",
        MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
      );
      expect((await inspectEncoder()).encoder.status).toBe("missing");
      advertisedAdapters.push(MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME);
      const { encoder, bridgedChoice } = await inspectEncoder();
      expect(encoder.status).toBe("installed");
      expect(bridgedChoice.encoderBridgeAdapter?.isInstalled).toBe(true);
      expect(bridgedChoice.missingNodes).toEqual([]);
      loaders = {};
      expect(
        (await inspectEncoder()).snapshot.missingWorkflowNodes.map(
          ({ name }) => name
        )
      ).toContain("PlatosKeyPatchCLIP");
    });

    it("blames MiniMax H3 and not the text model when a bridged render fails", async () => {
      await service.recordFailure(endpoint, "CUDA out of memory", {
        model: {
          class_type: "UNETLoader",
          inputs: {
            unet_name: "minimax_h3_ref2va_pruned_int8_convrot.safetensors"
          }
        },
        encoder: {
          class_type: "CLIPLoader",
          inputs: {
            clip_name: MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
            type: "minimax"
          }
        }
      });
      const problems = (await store.endpoint(endpoint)).problems;
      expect(problems?.minimax).toBeDefined();
      expect(problems?.["text:comfy"]).toBeUndefined();
    });
  });
});
