import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultModelPreferences } from "../../shared/defaultModelPreferences";
import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import {
  MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
} from "../../shared/minimaxH3EncoderBridge";
import { MINIMAX_H3_SPEEDUPS } from "../../shared/minimaxH3Speedups";
import type { EndpointModelSettings } from "../../shared/modelSettings";
import { probeComfyRenderModel } from "../imageRenders/comfyModelValidation";
import { listModelGroupItems } from "../localSetup/listModelGroupItems";
import { probeScriptSetup } from "../localSetup/probeScriptSetup";
import { readRunningComfyAvailability } from "../localSetup/readRunningComfyAvailability";
import { resolveSetupRequirements } from "../localSetup/resolveSetupRequirements";
import { LOCAL_SCRIPT_TEXT_MODEL_FILES } from "../scriptProjects/comfyScriptProjectClient";

import { applyModelGraphSettings } from "./applyModelGraphSettings";
import { configureModelRuntimeHooks } from "./modelRuntimeHooks";

describe("configured model readiness", () => {
  let settings: EndpointModelSettings;
  let files: string[];
  let isSystemStatsAvailable: boolean;
  let comfyVersion: string;
  const configuredGguf = vi.fn();
  let binding:
    | { filename: string; preset: "pdd_acc_8_step" | "pika_flex_8_step" }
    | undefined;
  const endpoint = "http://127.0.0.1:8188";
  beforeEach(() => {
    settings = { models: {}, memoryPolicy: "auto" };
    configuredGguf.mockReset();
    binding = undefined;
    isSystemStatsAvailable = true;
    comfyVersion = "0.38.0";
    files = LOCAL_MODEL_DEFINITIONS.flatMap((definition) =>
      definition.variants.flatMap((variant) =>
        variant.components.map((component) => component.filename)
      )
    );
    files.push(MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME);
    configureModelRuntimeHooks({
      configuredGguf,
      miniMaxSpeedupBinding: async () => binding,
      prepare: async (_endpoint, graph, preserveSpeedup) =>
        applyModelGraphSettings(
          graph,
          settings,
          "qwen38-27b-w4a8",
          { encoderCpu: true, tiledDecode: true },
          preserveSpeedup
        ),
      observe: async () => {},
      refreshHostIfLastSeenOffline: async () => {},
      memoryPolicy: async () => "auto",
      failed: async () => {}
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (value: string) => {
        const route = new URL(value).pathname;
        if (route === "/system_stats" && !isSystemStatsAvailable)
          return new Response(null, { status: 503 });
        if (route === "/system_stats")
          return Response.json({
            system: {
              comfyui_version: comfyVersion,
              argv: [path.resolve("ComfyUI/main.py")]
            }
          });
        if (route === "/experiment/models")
          return Response.json([
            {
              name: "clip_gguf",
              folders: [path.resolve("ComfyUI/models/text_encoders")]
            }
          ]);
        if (route === "/models/clip_gguf")
          return Response.json(files.filter((file) => file.endsWith(".gguf")));
        if (route.startsWith("/models/")) return Response.json([]);
        const name = decodeURIComponent(route.split("/").at(-1)!);
        if (name === "UnetLoaderGGUF") return Response.json({});
        return Response.json({
          [name]: {
            input: {
              required: Object.fromEntries(
                [
                  "unet_name",
                  "clip_name",
                  "vae_name",
                  "lora_name",
                  "pdd_file",
                  "key_file"
                ].map((input) => [input, [files]])
              )
            }
          }
        });
      })
    );
  });
  afterEach(() => {
    configureModelRuntimeHooks(null);
    vi.unstubAllGlobals();
  });
  it("validates the actual custom image loader and file instead of requiring the original GGUF download", async () => {
    const preferences = defaultModelPreferences("gguf-q5-4step");
    preferences.bindings["gguf-q5-4step:main"] = "my-edit.safetensors";
    settings.models["qwen-edit"] = preferences;
    files = files.filter((name) => name !== "Qwen-Image-Edit-2511-Q5_K_M.gguf");
    files.push("my-edit.safetensors");
    const status = await probeComfyRenderModel(endpoint, "qwen");
    expect(status.ready).toBe(true);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some(
          ([url]) => typeof url === "string" && url.endsWith("/UNETLoader")
        )
    ).toBe(true);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some(
          ([url]) => typeof url === "string" && url.endsWith("/UnetLoaderGGUF")
        )
    ).toBe(false);
  });
  it.each(["pdd_acc_8_step", "pika_flex_8_step"] as const)(
    "checks the exact inherited %s file without requiring Pika HD",
    async (preset) => {
      binding = { filename: "custom/speedup.safetensors", preset };
      files = files.filter(
        (name) => name !== MINIMAX_H3_SPEEDUPS.pika_flex_8_step.filename
      );
      files.push("other/speedup.safetensors");
      expect((await probeScriptSetup(endpoint)).configuredSpeedup?.ready).toBe(
        false
      );
      files.push(binding.filename);
      expect((await probeScriptSetup(endpoint)).configuredSpeedup).toEqual({
        filename: binding.filename,
        ready: true
      });
    }
  );
  it("keeps the saved speedup ready when the ComfyUI version cannot be read", async () => {
    binding = {
      filename: MINIMAX_H3_SPEEDUPS.pika_flex_8_step.filename,
      preset: "pika_flex_8_step"
    };
    isSystemStatsAvailable = false;
    const status = await probeScriptSetup(endpoint);
    expect(status.nodes[0].status).toBe("unknown");
    expect(status.configuredSpeedup?.ready).toBe(true);
  });
  it("uses the same version gate for editor and Script Project renders", async () => {
    comfyVersion = "0.37.9";
    expect((await probeScriptSetup(endpoint)).ready).toBe(false);
    expect(
      await probeComfyRenderModel(endpoint, "minimax_h3_local")
    ).toMatchObject({
      ready: false,
      message: expect.stringContaining("0.38.0")
    });
    isSystemStatsAvailable = false;
    expect((await probeScriptSetup(endpoint)).ready).toBe(true);
    expect(
      (await probeComfyRenderModel(endpoint, "minimax_h3_local")).ready
    ).toBe(true);
  });
  it("checks the PDD file and loader only when PDD is selected", async () => {
    const pdd = MINIMAX_H3_SPEEDUPS.pdd_acc_8_step.filename;
    const preferences = defaultModelPreferences("int8");
    preferences.bindings["int8:lora"] = pdd;
    settings.models.minimax = preferences;
    const missing = await probeComfyRenderModel(endpoint, "minimax_h3_local");
    expect(missing.missingModels).toContain(pdd);
    files.push(pdd);
    expect(
      (await probeComfyRenderModel(endpoint, "minimax_h3_local")).ready
    ).toBe(true);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some(
          ([url]) =>
            typeof url === "string" && url.endsWith("/MiniMaxH3PDDAccApply")
        )
    ).toBe(true);
    delete preferences.bindings["int8:lora"];
    vi.mocked(fetch).mockClear();
    expect(
      (await probeComfyRenderModel(endpoint, "minimax_h3_local")).ready
    ).toBe(true);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some(
          ([url]) =>
            typeof url === "string" && url.endsWith("/MiniMaxH3PDDAccApply")
        )
    ).toBe(false);
  });
  it.each(["qwen38-27b-q3", "qwen38-27b-q5"] as const)(
    "keeps the W4A8 encoder and pinned downloads independent of %s text generation",
    async (scriptTextModel) => {
      settings.models.text = defaultModelPreferences(scriptTextModel);
      const serverSettings = {
        endpoint,
        scriptTextModel,
        vlmBackend: "qwen3-vl-4b-heretic-int8",
        textModelProvider: "local"
      } as const;
      const status = await probeScriptSetup(endpoint, serverSettings);
      expect(status.ready).toBe(true);
      expect(status.models.map((file) => file.name)).toContain(
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
      const text = status.optional.find((group) => group.id === "script-text")!;
      const filename = LOCAL_SCRIPT_TEXT_MODEL_FILES[scriptTextModel];
      expect(text.requirements.map((item) => item.name)).toEqual(
        expect.arrayContaining(["SimpleQwenVLggufV2", filename])
      );
      expect(
        text.requirements.every((item) => item.status === "installed")
      ).toBe(true);
      const requirements = await resolveSetupRequirements(serverSettings, [
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
        "SimpleQwenVLggufV2",
        filename
      ]);
      for (const item of requirements)
        expect(item.downloadSha256).toMatch(/^[a-f0-9]{64}$/);
      configuredGguf.mockResolvedValue({
        variant: scriptTextModel,
        path: null,
        filename,
        options: {
          layers: 0,
          context: 8192,
          batch: 256,
          offloadCache: false,
          memoryMap: true
        },
        isPackageInstalled: false
      });
      const incomplete = await probeScriptSetup(endpoint, serverSettings);
      expect(incomplete.ready).toBe(true);
      expect(
        incomplete.optional.find((group) => group.id === "script-text")
          ?.requirements
      ).toContainEqual(
        expect.objectContaining({
          name: "SimpleQwenVLggufV2",
          status: "missing"
        })
      );
      const items = listModelGroupItems({
        groupId: "local-llm",
        selectedModelGroupVariants: { "local-llm": scriptTextModel },
        localModelsRoot: path.resolve("install")
      });
      const available = await readRunningComfyAvailability(
        endpoint,
        scriptTextModel
      );
      expect(
        items
          .filter((item) => !available!(item, "local-llm"))
          .map((item) => item.kind)
      ).toEqual(["node-pack"]);
      configuredGguf.mockClear();
      await readRunningComfyAvailability(endpoint);
      expect(configuredGguf).not.toHaveBeenCalled();
    }
  );
  it("uses custom files in Script Project image/text readiness without inventing download links", async () => {
    const preferences = defaultModelPreferences("q5");
    preferences.bindings["q5:main"] = "my-image.safetensors";
    settings.models["qwen-image"] = preferences;
    files = files.filter((name) => name !== "qwen-image-2512-Q5_K_M.gguf");
    files.push("my-image.safetensors");
    const textPreferences = defaultModelPreferences("qwen38-27b-w4a8");
    textPreferences.bindings["qwen38-27b-w4a8:main"] = "my-text.safetensors";
    settings.models.text = textPreferences;
    files.push("my-text.safetensors");
    const status = await probeScriptSetup(endpoint);
    const image = status.optional.find(
      (group) => group.id === "qwen-image-sheet"
    )!;
    expect(
      image.requirements.every((item) => item.status === "installed")
    ).toBe(true);
    expect(
      image.requirements.find((item) => item.name === "my-image.safetensors")
    ).toMatchObject({ url: "", downloadUrl: undefined });
    const text = status.optional.find((group) => group.id === "script-text")!;
    expect(
      text.requirements.find((item) => item.name === "my-text.safetensors")
    ).toMatchObject({
      status: "installed",
      url: "",
      downloadUrl: undefined
    });
  });
  it("counts the configured native image model as available without requiring a GGUF node pack", async () => {
    const preferences = defaultModelPreferences("q5");
    preferences.bindings["q5:main"] = "my-image.safetensors";
    settings.models["qwen-image"] = preferences;
    files = files.filter((name) => name !== "qwen-image-2512-Q5_K_M.gguf");
    files.push("my-image.safetensors");
    const available = await readRunningComfyAvailability(endpoint);
    const items = listModelGroupItems({
      groupId: "qwen-image",
      selectedModelGroupVariants: {},
      localModelsRoot: path.resolve("install")
    });
    expect(available).not.toBeNull();
    expect(items.every((item) => available!(item, "qwen-image"))).toBe(true);
  });
  it("resolves the pinned download for a missing nested H3 encoder and checks its exact path", async () => {
    const preferences = defaultModelPreferences("int8");
    const nestedFile = `shared\\${MINIMAX_H3_BRIDGED_ENCODER_FILENAME}`;
    preferences.bindings["int8:encoder"] = nestedFile;
    settings.models.minimax = preferences;
    files.push(MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME);
    const missing = (await probeScriptSetup(endpoint)).models.find(
      (file) => file.name === MINIMAX_H3_BRIDGED_ENCODER_FILENAME
    )!;
    expect(missing.status).toBe("missing");
    expect(missing.folder).toBe(
      path.resolve("ComfyUI/models/text_encoders/shared")
    );
    const [download] = await resolveSetupRequirements(
      {
        endpoint,
        vlmBackend: "qwen3-vl-4b-heretic-int8",
        scriptTextModel: "qwen38-27b-w4a8",
        textModelProvider: "local"
      },
      [missing.name]
    );
    expect(download.folder).toBe(missing.folder);
    expect(download.downloadUrl).toBe(missing.downloadUrl);
    expect(download.downloadSha256).toBe(missing.downloadSha256);
    files.push(nestedFile);
    expect((await probeScriptSetup(endpoint)).ready).toBe(true);
  });
  it("requires the adapter and its node only while the bridged H3 encoder is selected", async () => {
    const adapter = MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME;
    const native = defaultModelPreferences("int8");
    native.bindings["int8:encoder"] =
      "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors";
    settings.models.minimax = native;
    files = files.filter((name) => name !== adapter);
    files.push(native.bindings["int8:encoder"]);
    const requestedBridgeNode = () =>
      vi
        .mocked(fetch)
        .mock.calls.some(
          ([url]) =>
            typeof url === "string" && url.endsWith("/PlatosKeyPatchCLIP")
        );
    expect(
      (await probeComfyRenderModel(endpoint, "minimax_h3_local")).ready
    ).toBe(true);
    expect(requestedBridgeNode()).toBe(false);

    const preferences = defaultModelPreferences("int8");
    preferences.bindings["int8:encoder"] = MINIMAX_H3_BRIDGED_ENCODER_FILENAME;
    settings.models.minimax = preferences;
    files = files.filter(
      (name) => name !== "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors"
    );
    expect(
      await probeComfyRenderModel(endpoint, "minimax_h3_local")
    ).toMatchObject({ ready: false, missingModels: [adapter] });
    const incompleteSetup = await probeScriptSetup(endpoint);
    expect(incompleteSetup.ready).toBe(false);
    expect(
      incompleteSetup.models.find((item) => item.name === adapter)
    ).toMatchObject({
      status: "missing",
      downloadUrl: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER.url,
      downloadSha256: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER.sha256
    });

    const encoderItem = listModelGroupItems({
      groupId: "minimal",
      selectedModelGroupVariants: {},
      localModelsRoot: path.resolve("install")
    }).find((item) => item.name === MINIMAX_H3_BRIDGED_ENCODER_FILENAME)!;
    const isEncoderItemAvailable = async () =>
      (await readRunningComfyAvailability(endpoint))!(encoderItem, "minimal");
    expect(await isEncoderItemAvailable()).toBe(true);
    settings.models.minimax = native;
    expect(await isEncoderItemAvailable()).toBe(false);
    settings.models.minimax = preferences;

    files.push(adapter);
    expect(
      (await probeComfyRenderModel(endpoint, "minimax_h3_local")).ready
    ).toBe(true);
    const completeSetup = await probeScriptSetup(endpoint);
    expect(completeSetup.ready).toBe(true);
    expect(completeSetup.nodes.map((item) => item.name)).toContain(
      "PlatosKeyPatchCLIP"
    );
    expect(await isEncoderItemAvailable()).toBe(true);
  });
});
