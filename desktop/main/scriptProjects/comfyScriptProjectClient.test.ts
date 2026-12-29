import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MINIMAX_H3_SPEEDUP_IDS,
  MINIMAX_H3_SPEEDUPS
} from "../../shared/minimaxH3Speedups";
import { MINIMAX_H3_STEP_LORAS } from "../../shared/minimaxH3StepLoras";
import { ComfyClient, COMFY_LOST_PROMPT_MESSAGE } from "../comfy/ComfyClient";
import type { ComfyGraph } from "../comfy/comfyGraph";
import { ComfyQwenClient } from "../imageRenders/comfyQwenClient";
import { TextGenerationError } from "../vlm/structuredText";

import {
  buildMiniMaxH3Graph,
  buildMiniMaxH3ReferenceInputs,
  ComfyScriptProjectClient,
  LOCAL_H3_MODELS,
  LOCAL_SCRIPT_VIDEO_CRF,
  LOCAL_SCRIPT_MODEL_FILES,
  LOCAL_SCRIPT_TEXT_MODEL_FILES,
  withOpeningFrameGuide
} from "./comfyScriptProjectClient";

const offlineProgressMonitor = {
  watch: () => undefined,
  forget: () => undefined,
  livePrompt: () => null,
  waitForSettle: () => Promise.resolve(),
  resetConnection: () => undefined
};

describe("ComfyScriptProjectClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("uses Qwen Image Edit with the master image for design variants", async () => {
    const submit = vi
      .spyOn(ComfyQwenClient.prototype, "submit")
      .mockResolvedValue("edit-1");
    vi.spyOn(ComfyQwenClient.prototype, "poll").mockResolvedValue({
      state: "finished",
      bytes: Buffer.from("edited")
    });
    const client = new ComfyScriptProjectClient("http://127.0.0.1:8188");

    await expect(
      client.runImageEdit({
        sourcePath: "C:/refs/mara.png",
        prompt: "Keep Mara identical; change only the coat",
        seed: 7
      })
    ).resolves.toEqual(Buffer.from("edited"));
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        imagePaths: ["C:/refs/mara.png"],
        prompt: "Keep Mara identical; change only the coat",
        seed: 7
      })
    );
  });

  const stubTextGeneration = (
    promptStatus: Record<string, unknown>,
    comfyVersion?: string,
    variant: keyof typeof LOCAL_SCRIPT_TEXT_MODEL_FILES = "qwen38-27b-w4a8"
  ) => {
    const submittedGraphs: ComfyGraph[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/system_stats"))
          return Response.json({ system: { comfyui_version: comfyVersion } });
        if (url.endsWith("/models/clip_gguf"))
          return Response.json([
            "shared/" + LOCAL_SCRIPT_TEXT_MODEL_FILES[variant]
          ]);
        if (url.endsWith("/experiment/models"))
          return Response.json([
            { name: "clip_gguf", folders: ["/host/models/text_encoders"] }
          ]);
        if (url.endsWith("/prompt")) {
          const requestBody = typeof init?.body === "string" ? init.body : "{}";
          submittedGraphs.push(
            (JSON.parse(requestBody) as { prompt: ComfyGraph }).prompt
          );
          return Response.json({
            prompt_id: `prompt-${submittedGraphs.length}`
          });
        }
        return Response.json({
          [url.split("/").at(-1) ?? ""]: {
            status: promptStatus,
            outputs: { "3": { text: ["{}"] } }
          }
        });
      })
    );
    const client = new ComfyScriptProjectClient(
      "http://127.0.0.1:8188",
      variant,
      new ComfyClient("http://127.0.0.1:8188", offlineProgressMonitor)
    );
    return { client, submittedGraphs };
  };

  it.each(["qwen38-27b-q3", "qwen38-27b-q5"] as const)(
    "runs all four text operations through llama.cpp for %s",
    async (variant) => {
      const { client, submittedGraphs } = stubTextGeneration(
        { status_str: "success", completed: true },
        "0.38.0",
        variant
      );
      await client.runCasting("casting");
      await client.runPromptAdaptation("adapt");
      await client.runVideoPrompt("video");
      await client.runScriptChat("chat");
      expect(submittedGraphs.map((graph) => graph["2"].inputs.mode)).toEqual([
        "direct_clean",
        "subprocess",
        "subprocess",
        "direct_clean"
      ]);
      expect(
        submittedGraphs.map(
          (graph) => JSON.parse(String(graph["1"].inputs.value)).max_tokens
        )
      ).toEqual([16000, 4600, 8000, 16000]);
      for (const graph of submittedGraphs) {
        expect(graph["2"].class_type).toBe("SimpleQwenVLggufV2");
        expect(JSON.parse(String(graph["1"].inputs.value)).model_path).toBe(
          "/host/models/text_encoders/shared/" +
            LOCAL_SCRIPT_TEXT_MODEL_FILES[variant]
        );
        expect(graph["3"].inputs.source).toEqual(["2", 0]);
      }
    }
  );

  it("generates text with ComfyUI's own nodes and a fresh seed for repeated casting requests", async () => {
    const { client, submittedGraphs } = stubTextGeneration({
      status_str: "success",
      completed: true
    });
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.2);

    await expect(client.runCasting("same script")).resolves.toBe("{}");
    await client.runCasting("same script");

    expect(
      submittedGraphs.map((graph) => graph["2"].inputs["sampling_mode.seed"])
    ).toEqual([Math.floor(0.1 * 2 ** 32), Math.floor(0.2 * 2 ** 32)]);
    expect(submittedGraphs[0]["1"]).toEqual({
      class_type: "CLIPLoader",
      inputs: {
        clip_name: LOCAL_SCRIPT_MODEL_FILES.llm,
        type: "stable_diffusion"
      }
    });
    expect(submittedGraphs[0]["2"]).toMatchObject({
      class_type: "TextGenerate",
      inputs: {
        clip: ["1", 0],
        max_length: 16_000,
        use_default_template: false,
        prompt: expect.stringMatching(
          /<\|im_start\|>user\nsame script<\|im_end\|>\n<\|im_start\|>assistant\n<think>\n$/
        )
      }
    });
  });

  it.each([
    "runCasting",
    "runVideoPrompt",
    "runScriptChat",
    "runPromptAdaptation"
  ] as const)(
    "blocks %s before submitting to an older ComfyUI host",
    async (operation) => {
      const { client, submittedGraphs } = stubTextGeneration({}, "0.37.9");
      await expect(client[operation]("prompt")).rejects.toThrow("0.38.0");
      expect(submittedGraphs).toHaveLength(0);
    }
  );
  it("reports a failed ComfyUI text run as a text generation error so callers can fall back", async () => {
    const { client } = stubTextGeneration({
      status_str: "error",
      completed: false,
      messages: [
        [
          "execution_error",
          { node_type: "TextGenerate", exception_message: "CUDA out of memory" }
        ]
      ]
    });

    const casting = client.runCasting("script");
    await expect(casting).rejects.toBeInstanceOf(TextGenerationError);
    await expect(casting).rejects.toThrow("ran out of GPU memory");
  });

  it.each(["CLIPLoader", "PreviewAny", undefined])(
    "surfaces a failure outside text generation (%s) during prompt adaptation",
    async (nodeType) => {
      const { client } = stubTextGeneration({
        status_str: "error",
        messages: [
          [
            "execution_error",
            { node_type: nodeType, exception_message: "Model unavailable" }
          ]
        ]
      });
      const adaptation = client.runPromptAdaptation("prompt");
      await expect(adaptation).rejects.toThrow("Model unavailable");
      await expect(adaptation).rejects.not.toBeInstanceOf(TextGenerationError);
    }
  );

  it("surfaces an interrupted text run instead of letting callers fall back", async () => {
    const { client } = stubTextGeneration({
      status_str: "error",
      completed: false,
      messages: [["execution_interrupted", { node_type: "TextGenerate" }]]
    });

    const adaptation = client.runPromptAdaptation("prompt");
    await expect(adaptation).rejects.toThrow();
    await expect(adaptation).rejects.not.toBeInstanceOf(TextGenerationError);
  });

  it("surfaces a text run lost in a ComfyUI restart instead of letting callers fall back", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.endsWith("/prompt"))
          return Response.json({ prompt_id: "lost" });
        return Response.json(
          url.endsWith("/queue") ? { queue_running: [], queue_pending: [] } : {}
        );
      })
    );
    const client = new ComfyScriptProjectClient(
      "http://127.0.0.1:8188",
      "qwen38-27b-w4a8",
      new ComfyClient("http://127.0.0.1:8188", offlineProgressMonitor)
    );

    const adaptation = client.runPromptAdaptation("prompt");
    await expect(adaptation).rejects.toThrow(COMFY_LOST_PROMPT_MESSAGE);
    await expect(adaptation).rejects.not.toBeInstanceOf(TextGenerationError);
  });

  it("uses Comfy V3 autogrow paths for MiniMax H3 references", () => {
    const inputs = buildMiniMaxH3ReferenceInputs(["20", "21"], ["40", "41"]);

    expect(inputs).toEqual({
      "ref_images.ref_image_0": ["20", 0],
      "ref_images.ref_image_1": ["21", 0],
      "ref_videos.ref_video_0": ["40", 0],
      "ref_video_audios.ref_video_audio_0": ["40", 2],
      "ref_videos.ref_video_1": ["41", 0],
      "ref_video_audios.ref_video_audio_1": ["41", 2]
    });
    expect(Object.keys(inputs)).not.toContain("ref_image_1");
  });

  it.each([2, 4, 8] as const)(
    "builds the supplied FastH3 baseline for the %i-step preset",
    (steps) => {
      const graph = buildMiniMaxH3Graph({
        prompt: "move naturally",
        width: 1280,
        height: 736,
        length: 243,
        steps,
        noiseSeed: 123_456,
        referenceInputs: { "ref_images.ref_image_0": ["20", 0] }
      });

      expect(graph["2"]).toEqual({
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: ["1", 0],
          lora_name: MINIMAX_H3_STEP_LORAS[steps].loraFile,
          strength_model: 1
        }
      });
      expect(graph["3"]).toEqual({
        class_type: "MiniMaxChunkFeedForward",
        inputs: { model: ["2", 0], chunks: 4, seq_threshold: 4096 }
      });
      expect(graph["5"].inputs.clip_name).toBe(
        LOCAL_SCRIPT_MODEL_FILES.videoClipVanilla
      );
      expect(graph["8"].inputs).toMatchObject({
        ref_image_size: "match",
        "ref_images.ref_image_0": ["20", 0]
      });
      expect(graph["9"]).toEqual({
        class_type: "RandomNoise",
        inputs: { noise_seed: 123_456 }
      });
      expect(graph["10"]).toEqual({
        class_type: "BasicGuider",
        inputs: { model: ["4", 0], conditioning: ["8", 0] }
      });
      expect(graph["12"].inputs).toMatchObject({
        model: ["4", 0],
        scheduler: "simple",
        steps,
        denoise: 1
      });
      expect(graph["13"].class_type).toBe("SamplerCustomAdvanced");
      expect(graph["13"].inputs.sigmas).toEqual(["12", 0]);
      expect(graph["14"].inputs.samples).toEqual(["13", 0]);
      expect(graph["15"].inputs.samples).toEqual(["13", 0]);
      expect(graph["17"].inputs).toMatchObject({
        format: "auto",
        "format.codec": "h264",
        "format.codec.encoding": "re-encode",
        "format.codec.encoding.crf": LOCAL_SCRIPT_VIDEO_CRF
      });
      expect(Object.values(graph).map((node) => node.class_type)).not.toContain(
        "DisableNoise"
      );
    }
  );

  it.each(MINIMAX_H3_SPEEDUP_IDS)(
    "renders the explicit %s preset with its file and schedule",
    (speedup) => {
      const graph = buildMiniMaxH3Graph({
        speedup,
        steps: 8,
        prompt: "",
        width: 512,
        height: 512,
        length: 49,
        noiseSeed: 0,
        referenceInputs: {}
      });
      const preset = MINIMAX_H3_SPEEDUPS[speedup];
      if (speedup === "pdd_acc_8_step") {
        expect(graph["2"]).toMatchObject({
          class_type: "MiniMaxH3PDDAccApply",
          inputs: { pdd_file: preset.filename, model: ["4", 0] }
        });
        expect(graph["13"].inputs.sigmas).toEqual(["2", 1]);
        expect(graph["3"].inputs.model).toEqual(["1", 0]);
        expect(graph["12"]).toBeUndefined();
      } else {
        expect(graph["2"].inputs.lora_name).toBe(preset.filename);
        expect(graph["12"].inputs.steps).toBe(preset.steps);
        expect(graph["13"].inputs.sigmas).toEqual(["12", 0]);
      }
    }
  );

  it("uses the HD step LoRA instead of the retired PDD accelerator at eight steps", () => {
    const graph = buildMiniMaxH3Graph({
      prompt: "move naturally",
      width: 1280,
      height: 736,
      length: 243,
      steps: 8,
      noiseSeed: 123_456,
      referenceInputs: { "ref_images.ref_image_0": ["20", 0] }
    });

    expect(graph["2"].inputs.lora_name).toBe(
      "pika_h3_flex_turbo_8step_hd_ref2va.safetensors"
    );
    expect(graph["12"].inputs.steps).toBe(8);
    expect(Object.values(graph).map((node) => node.class_type)).not.toContain(
      "MiniMaxH3PDDAccApply"
    );
  });

  it.each([2, 4, 8] as const)(
    "builds the legacy KSampler workflow with the %i-step preset",
    (steps) => {
      const graph = buildMiniMaxH3Graph({
        prompt: "move naturally",
        width: 1280,
        height: 736,
        length: 90,
        steps,
        noiseSeed: 654_321,
        workflow: "legacy_ksampler",
        referenceInputs: { "ref_images.ref_image_0": ["20", 0] }
      });

      expect(graph["2"].inputs).toMatchObject({
        model: ["1", 0],
        lora_name: MINIMAX_H3_STEP_LORAS[steps].loraFile
      });
      expect(graph["5"].inputs.clip_name).toBe(
        LOCAL_SCRIPT_MODEL_FILES.videoClipVanilla
      );
      expect(graph["9"]).toEqual({
        class_type: "KSampler",
        inputs: {
          model: ["4", 0],
          positive: ["8", 0],
          negative: ["8", 0],
          latent_image: ["8", 1],
          seed: 654_321,
          steps,
          cfg: 1,
          sampler_name: "euler",
          scheduler: "simple",
          denoise: 1
        }
      });
      expect(graph["10"]).toEqual({
        class_type: "LTXVSeparateAVLatent",
        inputs: { av_latent: ["9", 0] }
      });
      const nodeTypes = Object.values(graph).map((node) => node.class_type);
      expect(graph["17"].inputs).toMatchObject({
        format: "auto",
        "format.codec": "h264",
        "format.codec.encoding": "re-encode",
        "format.codec.encoding.crf": LOCAL_SCRIPT_VIDEO_CRF
      });
      expect(nodeTypes).not.toContain("MiniMaxChunkFeedForward");
      expect(nodeTypes).not.toContain("SamplerCustomAdvanced");
    }
  );

  it.each([
    ["fast_h3", "heretic", LOCAL_SCRIPT_MODEL_FILES.videoClip],
    ["fast_h3", "vanilla", LOCAL_SCRIPT_MODEL_FILES.videoClipVanilla],
    ["legacy_ksampler", "heretic", LOCAL_SCRIPT_MODEL_FILES.videoClip],
    ["legacy_ksampler", "vanilla", LOCAL_SCRIPT_MODEL_FILES.videoClipVanilla]
  ] as const)(
    "uses the %s topology with the %s text encoder",
    (workflow, textEncoder, expectedClip) => {
      const graph = buildMiniMaxH3Graph({
        prompt: "move naturally",
        width: 1280,
        height: 736,
        length: 90,
        steps: 4,
        noiseSeed: 123,
        workflow,
        textEncoder,
        referenceInputs: { "ref_images.ref_image_0": ["20", 0] }
      });

      expect(graph["5"].inputs.clip_name).toBe(expectedClip);
    }
  );

  it("uses the selected MiniMax H3 checkpoint without changing the workflow", () => {
    const graph = buildMiniMaxH3Graph({
      prompt: "dynamic sword fight",
      width: 1280,
      height: 736,
      length: 124,
      steps: 4,
      noiseSeed: 999,
      videoModel: "singularity",
      referenceInputs: { "ref_images.ref_image_0": ["20", 0] }
    });

    expect(graph["1"].inputs.unet_name).toBe(LOCAL_H3_MODELS.singularity);
    expect(graph["2"].inputs.lora_name).toBe(MINIMAX_H3_STEP_LORAS[4].loraFile);
    expect(graph["8"].class_type).toBe("MiniMaxH3ReferenceToVideo");
  });
});

describe("withOpeningFrameGuide", () => {
  it.each(["fast_h3", "legacy_ksampler"] as const)(
    "pins the predecessor's last frame as frame 0 of the %s render",
    (workflow) => {
      const graph = withOpeningFrameGuide(
        buildMiniMaxH3Graph({
          prompt: "hold the frame",
          width: 1280,
          height: 736,
          length: 121,
          steps: 4,
          noiseSeed: 1,
          workflow,
          referenceInputs: { "ref_images.ref_image_0": ["20", 0] }
        }),
        "last-frame.png"
      );

      expect(graph["59"]).toEqual({
        class_type: "LoadImage",
        inputs: { image: "last-frame.png" }
      });
      expect(graph["60"]).toEqual({
        class_type: "MiniMaxH3AddGuide",
        inputs: {
          positive: ["8", 0],
          latent: ["8", 1],
          vae: ["6", 0],
          image: ["59", 0],
          frame_idx: 0
        }
      });
      const guidedConditioningLinks = Object.values(graph).flatMap((node) =>
        ["conditioning", "positive"].flatMap((inputName) =>
          node === graph["60"] ? [] : [node.inputs[inputName]]
        )
      );
      expect(guidedConditioningLinks).toContainEqual(["60", 0]);
      expect(guidedConditioningLinks).not.toContainEqual(["8", 0]);
    }
  );
});
