import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultModelPreferences } from "../../shared/defaultModelPreferences";
import { QWEN38_GGUF_FILES } from "../../shared/localModelManifest";
import { MINIMAX_H3_SPEEDUPS } from "../../shared/minimaxH3Speedups";
import type { LibrarySettings } from "../librarySettings";
import * as fileHash from "../localSetup/hashFile";

const probe = vi.hoisted(() => vi.fn());
const readLlamaCppPackageInstalled = vi.hoisted(() => vi.fn());
vi.mock("./readLlamaCppPackageInstalled", () => ({
  readLlamaCppPackageInstalled
}));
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

import { ModelSettingsService } from "./ModelSettingsService";
import { ModelSettingsStore } from "./ModelSettingsStore";

describe("ModelSettingsService", () => {
  let directory: string,
    root: string,
    store: ModelSettingsStore,
    service: ModelSettingsService;
  let loaders: Record<string, unknown>;
  let offline = false;
  let isTextLoaderNodeInstalled = true;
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
      path.join(root, "models", "text_encoders", "custom.gguf"),
      "model bytes"
    );
    store = new ModelSettingsStore(path.join(directory, "models.json"));
    const settings = {
      getComfyEndpoint: async () => endpoint,
      getScriptTextModel: async () => "qwen38-27b-q3",
      getSetupScriptTextModel: async () => "qwen38-27b-q3",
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
    loaders = {};
    offline = false;
    isTextLoaderNodeInstalled = true;
    isPreviewAnyNodeInstalled = true;
    isUpscaleNodeInstalled = true;
    attentionOptions = undefined;
    readLlamaCppPackageInstalled.mockReset().mockResolvedValue(true);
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
                  comfyui_version: "0.3.75",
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
                    ...(isTextLoaderNodeInstalled
                      ? { SimpleQwenVLggufV2: { input: { required: {} } } }
                      : {}),
                    PrimitiveStringMultiline: {},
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
          filename: "custom.gguf"
        })
      ).status
    ).toBe("success");
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    expect(await service.textModelPath(endpoint)).toBe(
      path.join(root, "models", "text_encoders", "custom.gguf")
    );
    const graph = {
      a: {
        class_type: "PrimitiveStringMultiline",
        inputs: { value: '{"max_tokens":16000}' }
      },
      b: {
        class_type: "SimpleQwenVLggufV2",
        inputs: { config_override: ["a", 0] }
      }
    };
    const prepared = await service.prepare(endpoint, graph);
    expect(JSON.parse(String(prepared.a.inputs.value)).model_path).toContain(
      "custom.gguf"
    );
  });
  it.each(["qwen38-27b-q3", "qwen38-27b-q5"] as const)(
    "accepts both $0 hashes while recommending only the pinned download",
    async (variant) => {
      const current = QWEN38_GGUF_FILES[variant];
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
      for (const revision of [current.previousVersion, current]) {
        hash.mockResolvedValueOnce(revision.sha256);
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
    }
  );
  it("does not accept a file hash as proof of tensor compatibility", async () => {
    await service.check({
      model: "text",
      action: "hash",
      filename: "custom.gguf"
    });
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
    await expect(
      service.save({ model: "text", preferences, memoryPolicy: "auto" })
    ).rejects.toThrow("Check the candidate");
  });
  it("requires a new compatibility check after a candidate changes", async () => {
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.gguf"
    });
    await writeFile(
      path.join(root, "models", "text_encoders", "custom.gguf"),
      "different model contents"
    );
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
    await expect(
      service.save({ model: "text", preferences, memoryPolicy: "auto" })
    ).rejects.toThrow("changed after");
  });
  it("retains the successful version for an offline endpoint without copying it to another URL", async () => {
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
      expect.arrayContaining(["custom.gguf"])
    );
  });
  it("records actual workflow GPU failures without classifying generic failures as OOM", async () => {
    await service.recordFailure(endpoint, "Failed to load model from file", {
      a: { class_type: "SimpleQwenVLggufV2", inputs: {} }
    });
    expect((await store.endpoint(endpoint)).problems?.text.details?.kind).toBe(
      "load-failure"
    );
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
    const key = "text:qwen38-27b-q3:main:Qwen3.8-27B-UD-Q3_K_XL.gguf";
    await store.recordProblem(endpoint, key, {
      status: "success",
      message: "Loaded"
    });
    await service.recordFailure(endpoint, "CUDA out of memory", {
      text: { class_type: "SimpleQwenVLggufV2", inputs: {} }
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
    const key = "text:qwen38-27b-q3:main:Qwen3.8-27B-UD-Q3_K_XL.gguf";
    await store.recordProblem(endpoint, key, {
      status: "mismatch",
      message: "Wrong model"
    });
    await store.recordProblem(endpoint, "text", {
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
      filename: "custom.gguf"
    });
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.gguf"
    });
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find((choice) => choice.filename === "custom.gguf");
    expect(custom).toMatchObject({
      hasPassedModelCheck: false,
      formatCheckOutcome: "passed",
      loadTestOutcome: "failed"
    });
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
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
      filename: "custom.gguf"
    });
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.gguf"
    });
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find((choice) => choice.filename === "custom.gguf");
    expect(custom).toMatchObject({
      hasPassedModelCheck: true,
      formatCheckOutcome: "inconclusive",
      loadTestOutcome: "passed"
    });
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    expect(
      (await service.inspect({ model: "text" })).components[0].selectedFile
    ).toBe("custom.gguf");
  });
  it("replaces a passed load test with a load test that throws", async () => {
    probe.mockResolvedValue({ status: "success", message: "Loaded" });
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.gguf"
    });
    await service.check({
      model: "text",
      action: "load",
      filename: "custom.gguf"
    });
    probe.mockRejectedValue(new Error("Model probe timed out"));
    const failedLoadTest = await service.check({
      model: "text",
      action: "load",
      filename: "custom.gguf"
    });
    expect(failedLoadTest.message).toBe("Model probe timed out");
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find((choice) => choice.filename === "custom.gguf");
    expect(custom).toMatchObject({
      hasPassedModelCheck: false,
      formatCheckOutcome: "passed",
      loadTestOutcome: "failed"
    });
    await writeFile(
      path.join(root, "models", "text_encoders", "custom.gguf"),
      "replaced model file"
    );
    const replaced = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find((choice) => choice.filename === "custom.gguf");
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
      filename: "custom.gguf"
    });
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.components[0].problem).toBeNull();
    expect(
      snapshot.components[0].choices.find(
        (choice) => choice.filename === "custom.gguf"
      )?.loadTestOutcome
    ).toBe("failed");
  });
  it("keeps a passed compatibility check after the file is hashed", async () => {
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.gguf"
    });
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    await service.check({
      model: "text",
      action: "hash",
      filename: "custom.gguf"
    });
    const custom = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find((choice) => choice.filename === "custom.gguf");
    expect(custom?.hasPassedModelCheck).toBe(true);
    expect(custom?.latestFileCheck).toMatchObject({
      kind: "hash",
      outcome: "passed"
    });
  });
  it("budgets automatic text GPU layers from total VRAM, because ComfyUI frees its own models before loading", async () => {
    await service.check({
      model: "text",
      action: "compatibility",
      filename: "custom.gguf"
    });
    const preferences = defaultModelPreferences("qwen38-27b-q3");
    preferences.bindings = { "qwen38-27b-q3:main": "custom.gguf" };
    await service.save({ model: "text", preferences, memoryPolicy: "auto" });
    const prepared = await service.prepare(endpoint, {
      "1": {
        class_type: "PrimitiveStringMultiline",
        inputs: { value: JSON.stringify({ n_gpu_layers: -1 }) }
      },
      "2": {
        class_type: "SimpleQwenVLggufV2",
        inputs: { config_override: ["1", 0] }
      }
    });
    const config = JSON.parse(String(prepared["1"].inputs.value));
    expect(config.n_gpu_layers).toBe(-1);
    expect(config.offload_kqv).toBe(true);
  });
  it("lists only GGUF files for the llama.cpp text model", async () => {
    await writeFile(
      path.join(root, "models", "text_encoders", "image_encoder.safetensors"),
      "encoder bytes"
    );
    const filenames = (
      await service.inspect({ model: "text" })
    ).components[0].choices.map((choice) => choice.filename);
    expect(filenames).toContain("custom.gguf");
    expect(filenames).not.toContain("image_encoder.safetensors");
  });
  it("lists the node pack a file needs when its loader is missing on the host", async () => {
    isTextLoaderNodeInstalled = false;
    const snapshot = await service.inspect({ model: "text" });
    const custom = snapshot.components[0].choices.find(
      (choice) => choice.filename === "custom.gguf"
    );
    expect(custom?.missingNodes).toEqual([
      expect.objectContaining({
        name: "SimpleQwenVLggufV2",
        installKind: "node",
        url: "https://github.com/KLL535/ComfyUI_Simple_Qwen3-VL-gguf"
      })
    ]);
    expect(snapshot.missingWorkflowNodes).toEqual(custom?.missingNodes);
    expect(snapshot.missingWorkflowNodes[0].downloadUrl).toBeTruthy();
    isTextLoaderNodeInstalled = true;
    const customWithNodes = (
      await service.inspect({ model: "text" })
    ).components[0].choices.find((choice) => choice.filename === "custom.gguf");
    expect(customWithNodes?.missingNodes).toEqual([]);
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
  it("reports llama.cpp missing from ComfyUI's Python even though the Qwen node is installed", async () => {
    readLlamaCppPackageInstalled.mockResolvedValue(false);
    const snapshot = await service.inspect({ model: "text" });
    expect(snapshot.loadersAvailable).toBe(true);
    expect(snapshot.isLlamaCppPackageInstalled).toBe(false);
    expect(readLlamaCppPackageInstalled).toHaveBeenCalledWith("python");
    expect(
      (await service.inspect({ model: "qwen-image" }))
        .isLlamaCppPackageInstalled
    ).toBeNull();
    expect(
      (await service.check({ model: "text", action: "runtime" })).message
    ).toContain("llama-cpp-python is not installed");
  });
});
