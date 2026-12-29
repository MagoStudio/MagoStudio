import { describe, expect, it } from "vitest";

import { defaultModelPreferences } from "../../shared/defaultModelPreferences";
import { MINIMAX_H3_BRIDGED_ENCODER_FILENAME } from "../../shared/minimaxH3EncoderBridge";
import { MINIMAX_H3_SPEEDUPS } from "../../shared/minimaxH3Speedups";
import type { EndpointModelSettings } from "../../shared/modelSettings";
import type { ComfyGraph } from "../comfy/comfyGraph";
import { buildMiniMaxH3LocalGraph } from "../imageRenders/comfyMiniMaxH3Client";
import { buildMiniMaxH3Graph } from "../scriptProjects/comfyScriptProjectClient";

import { applyModelGraphSettings } from "./applyModelGraphSettings";

describe("applyModelGraphSettings", () => {
  const textGraph = (): ComfyGraph => ({
    "1": {
      class_type: "CLIPLoader",
      inputs: {
        clip_name: "qwen3.8_27b_w4a8.safetensors",
        type: "stable_diffusion"
      }
    },
    "2": { class_type: "TextGenerate", inputs: { clip: ["1", 0] } }
  });
  it("loads a custom text file on the CPU without mutating the caller graph", () => {
    const text = defaultModelPreferences("qwen38-27b-w4a8");
    text.bindings["qwen38-27b-w4a8:main"] = "custom.safetensors";
    text.encoderDevice = "cpu";
    const graph = textGraph();
    const next = applyModelGraphSettings(
      graph,
      { models: { text }, memoryPolicy: "auto" },
      "qwen38-27b-w4a8",
      { encoderCpu: true, tiledDecode: false }
    );
    expect(next["1"]).toEqual({
      class_type: "CLIPLoader",
      inputs: {
        clip_name: "custom.safetensors",
        type: "stable_diffusion",
        device: "cpu"
      }
    });
    expect(graph).toEqual(textGraph());
  });
  it("leaves the recommended text model and its automatic device unchanged", () => {
    expect(
      applyModelGraphSettings(
        textGraph(),
        { models: {}, memoryPolicy: "auto" },
        "qwen38-27b-w4a8"
      )
    ).toEqual(textGraph());
  });
  it("switches the Qwen edit quant, step LoRA and loader together", () => {
    const preferences = defaultModelPreferences("native-int8-8step");
    const graph: ComfyGraph = {
      a: {
        class_type: "UnetLoaderGGUF",
        inputs: { unet_name: "Qwen-Image-Edit-2511-Q5_K_M.gguf" }
      },
      b: {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "qwen_2.5_vl_7b_fp8_scaled.safetensors",
          type: "qwen_image",
          device: "default"
        }
      },
      c: {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          lora_name:
            "Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors"
        }
      },
      d: { class_type: "KSampler", inputs: { steps: 4 } }
    };
    const next = applyModelGraphSettings(
      graph,
      { models: { "qwen-edit": preferences }, memoryPolicy: "auto" },
      "qwen38-27b-w4a8"
    );
    expect(next.a).toEqual({
      class_type: "UNETLoader",
      inputs: {
        unet_name: "qwen_image_edit_2511_int8_convrot.safetensors",
        weight_dtype: "default"
      }
    });
    expect(next.c.inputs.lora_name).toContain("8steps");
    expect(next.d.inputs.steps).toBe(8);
  });
  it("does not use the FLUX 4B encoder when the selected profile is 9B", () => {
    const preferences = defaultModelPreferences("flux2-klein-9b-q8");
    const graph: ComfyGraph = {
      a: {
        class_type: "UnetLoaderGGUF",
        inputs: { unet_name: "flux-2-klein-4b-Q8_0.gguf" }
      },
      b: {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "qwen_3_4b.safetensors",
          type: "flux2",
          device: "default"
        }
      }
    };
    const next = applyModelGraphSettings(
      graph,
      { models: { flux: preferences }, memoryPolicy: "auto" },
      "qwen38-27b-w4a8"
    );
    expect(next.a.inputs.unet_name).toBe("flux-2-klein-9b-Q8_0.gguf");
    expect(next.b.inputs.clip_name).toBe("qwen_3_8b_fp8mixed.safetensors");
  });
  it("keeps MiniMax audio/video VAEs and image files independent", () => {
    const mini = defaultModelPreferences("int8");
    mini.bindings = {
      "int8:main": "custom-minimax.safetensors",
      "int8:videoVae": "custom-video-vae.safetensors"
    };
    mini.encoderDevice = "cpu";
    const settings: EndpointModelSettings = {
      models: { minimax: mini },
      memoryPolicy: "auto"
    };
    const graph: ComfyGraph = {
      a: {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "minimax_h3_ref2va_pruned_int8_convrot.safetensors"
        }
      },
      b: {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors",
          type: "minimax",
          device: "default"
        }
      },
      v: {
        class_type: "VAELoader",
        inputs: { vae_name: "minimax_h3_video_vae_fp16.safetensors" }
      },
      x: {
        class_type: "VAELoader",
        inputs: { vae_name: "minimax_h3_audio_vae_fp32.safetensors" }
      }
    };
    const next = applyModelGraphSettings(graph, settings, "qwen38-27b-w4a8", {
      encoderCpu: true,
      tiledDecode: false
    });
    expect(next.a.inputs.unet_name).toBe("custom-minimax.safetensors");
    expect(next.v.inputs.vae_name).toBe("custom-video-vae.safetensors");
    expect(next.x.inputs.vae_name).toBe(
      "minimax_h3_audio_vae_fp32.safetensors"
    );
    expect(next.b.inputs).toMatchObject({ device: "cpu", type: "minimax" });
    expect(() =>
      applyModelGraphSettings(graph, settings, "qwen38-27b-w4a8")
    ).toThrow("does not advertise CPU");
  });
  it("only enables tiled decoding for an advertised capability on an image workflow", () => {
    const image = defaultModelPreferences("q5");
    image.tiledDecode = true;
    const graph: ComfyGraph = {
      a: {
        class_type: "UnetLoaderGGUF",
        inputs: { unet_name: "qwen-image-2512-Q5_K_M.gguf" }
      },
      v: {
        class_type: "VAEDecode",
        inputs: { vae: ["vae", 0], samples: ["sample", 0] }
      }
    };
    expect(() =>
      applyModelGraphSettings(
        graph,
        { models: { "qwen-image": image }, memoryPolicy: "auto" },
        "qwen38-27b-w4a8"
      )
    ).toThrow("Tiled decoding");
    expect(
      applyModelGraphSettings(
        graph,
        { models: { "qwen-image": image }, memoryPolicy: "auto" },
        "qwen38-27b-w4a8",
        { encoderCpu: false, tiledDecode: true }
      ).v
    ).toEqual({
      class_type: "VAEDecodeTiled",
      inputs: {
        vae: ["vae", 0],
        samples: ["sample", 0],
        tile_size: 512,
        overlap: 64
      }
    });
  });
  it("uses PDD from Model Settings unless Scenes selected its own speedup", () => {
    const graph = buildMiniMaxH3Graph({
      prompt: "",
      steps: 8,
      width: 512,
      height: 512,
      length: 49,
      noiseSeed: 0,
      referenceInputs: {}
    });
    const minimax = defaultModelPreferences("int8");
    minimax.miniMaxPddFilename = "custom-accelerator.safetensors";
    minimax.bindings["int8:lora"] = minimax.miniMaxPddFilename;
    const settings: EndpointModelSettings = {
      memoryPolicy: "auto",
      models: { minimax }
    };
    const configured = applyModelGraphSettings(
      graph,
      settings,
      "qwen38-27b-w4a8"
    );
    expect(configured["2"].class_type).toBe("MiniMaxH3PDDAccApply");
    expect(configured["2"].inputs.pdd_file).toBe(minimax.miniMaxPddFilename);
    expect(configured["13"].inputs.sigmas).toEqual(["2", 1]);
    const explicit = applyModelGraphSettings(
      graph,
      settings,
      "qwen38-27b-w4a8",
      undefined,
      true
    );
    expect(explicit["2"].inputs.lora_name).toBe(
      MINIMAX_H3_SPEEDUPS.pika_flex_8_step.filename
    );
    expect(explicit["13"].inputs.sigmas).toEqual(["12", 0]);
  });

  it("preserves a previously bound full-size two-step draft file", () => {
    const graph = buildMiniMaxH3Graph({
      prompt: "",
      steps: 8,
      width: 512,
      height: 512,
      length: 49,
      noiseSeed: 0,
      referenceInputs: {}
    });
    const minimax = defaultModelPreferences("int8");
    const filename = "old/pika_h3_flex_turbo_2step_draft_ref2va.safetensors";
    minimax.bindings["int8:lora"] = filename;
    const prepared = applyModelGraphSettings(
      graph,
      { memoryPolicy: "auto", models: { minimax } },
      "qwen38-27b-w4a8"
    );
    expect(prepared["2"].inputs.lora_name).toBe(filename);
    expect(prepared["12"].inputs.steps).toBe(2);
  });

  it("applies MiniMax overrides to Singularity/Heretic workflows without replacing their defaults implicitly", () => {
    const graph: ComfyGraph = {
      main: {
        class_type: "UNETLoader",
        inputs: {
          unet_name:
            "Minimax-h3_Singularity_ref2va_Pruned_v1.3_int8.safetensors",
          weight_dtype: "default"
        }
      },
      encoder: {
        class_type: "CLIPLoader",
        inputs: {
          clip_name:
            "qwen3vl_32b_h3_ultra_uncensored_heretic_int8_convrot.safetensors",
          type: "minimax"
        }
      },
      lora: {
        class_type: "LoraLoaderModelOnly",
        inputs: { lora_name: "pika_h3_flex_turbo_8step_hd_ref2va.safetensors" }
      }
    };
    const settings: EndpointModelSettings = {
      models: {},
      memoryPolicy: "auto"
    };
    expect(applyModelGraphSettings(graph, settings, "qwen38-27b-w4a8")).toEqual(
      graph
    );
    const preferences = defaultModelPreferences("int8");
    preferences.bindings = {
      "int8:main": "custom.gguf",
      "int8:encoder": "custom-encoder.safetensors",
      "int8:lora": "custom-lora.safetensors"
    };
    settings.models.minimax = preferences;
    const next = applyModelGraphSettings(graph, settings, "qwen38-27b-w4a8");
    expect(next.main).toMatchObject({
      class_type: "UnetLoaderGGUF",
      inputs: { unet_name: "custom.gguf" }
    });
    expect(next.main.inputs).not.toHaveProperty("weight_dtype");
    expect(next.encoder.inputs.clip_name).toBe("custom-encoder.safetensors");
    expect(next.lora.inputs.lora_name).toBe("custom-lora.safetensors");
  });
  const settingsWithBridgedEncoder = (): EndpointModelSettings => {
    const minimax = defaultModelPreferences("int8");
    minimax.bindings["int8:encoder"] = MINIMAX_H3_BRIDGED_ENCODER_FILENAME;
    return { models: { minimax }, memoryPolicy: "auto" };
  };
  const h3GraphInput = {
    prompt: "",
    width: 512,
    height: 512,
    steps: 8,
    referenceInputs: {}
  } as const;
  it.each([
    [
      "Script Project fast",
      () => buildMiniMaxH3Graph({ ...h3GraphInput, length: 124, noiseSeed: 1 })
    ],
    [
      "Script Project legacy with heretic",
      () =>
        buildMiniMaxH3Graph({
          ...h3GraphInput,
          length: 124,
          noiseSeed: 1,
          workflow: "legacy_ksampler",
          textEncoder: "heretic"
        })
    ],
    [
      "editor",
      () =>
        buildMiniMaxH3LocalGraph({
          ...h3GraphInput,
          lengthFrames: 124,
          seed: 1,
          referenceImages: [],
          useReferenceVideoAudio: false
        })
    ]
  ])("bridges the 27B encoder into the %s H3 graph", (_name, buildGraph) => {
    const settings = settingsWithBridgedEncoder();
    const textPreferences = defaultModelPreferences("qwen38-27b-w4a8");
    textPreferences.bindings["qwen38-27b-w4a8:main"] = "custom.safetensors";
    textPreferences.encoderDevice = "cpu";
    settings.models.text = textPreferences;
    const prepared = applyModelGraphSettings(
      buildGraph(),
      settings,
      "qwen38-27b-w4a8",
      { encoderCpu: true, tiledDecode: false }
    );
    expect(prepared["5"]).toEqual({
      class_type: "CLIPLoader",
      inputs: {
        clip_name: MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
        type: "minimax",
        device: "default"
      }
    });
    expect(prepared["5-encoder-bridge"]).toEqual({
      class_type: "PlatosKeyPatchCLIP",
      inputs: {
        clip: ["5", 0],
        key_file: "minimax_h3_32b_pk_lora_vision_qwen3.8_27b.safetensors",
        strength: 1
      }
    });
    expect(prepared["8"].inputs.clip).toEqual(["5-encoder-bridge", 0]);
    expect(
      applyModelGraphSettings(prepared, settings, "qwen38-27b-w4a8", {
        encoderCpu: true,
        tiledDecode: false
      })
    ).toEqual(prepared);
  });
  it("bridges H3 by default and respects an explicit native encoder", () => {
    const graph = buildMiniMaxH3Graph({
      ...h3GraphInput,
      length: 124,
      noiseSeed: 1
    });
    const prepared = applyModelGraphSettings(
      graph,
      { models: {}, memoryPolicy: "auto" },
      "qwen38-27b-w4a8"
    );
    expect(prepared["5"].inputs.clip_name).toBe(
      MINIMAX_H3_BRIDGED_ENCODER_FILENAME
    );
    expect(prepared["5-encoder-bridge"].class_type).toBe("PlatosKeyPatchCLIP");
    const minimax = defaultModelPreferences("int8");
    minimax.bindings["int8:encoder"] =
      "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors";
    expect(
      applyModelGraphSettings(
        graph,
        { models: { minimax }, memoryPolicy: "auto" },
        "qwen38-27b-w4a8"
      )
    ).toEqual(graph);
  });
  it("does not bridge the 27B file when it generates text", () => {
    expect(
      applyModelGraphSettings(
        textGraph(),
        settingsWithBridgedEncoder(),
        "qwen38-27b-w4a8"
      )
    ).toEqual(textGraph());
  });
});
