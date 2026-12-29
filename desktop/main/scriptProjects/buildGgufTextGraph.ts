/* oxlint-disable eslint/no-magic-numbers -- llama.cpp sampling and context parameters */
import type { GgufLoadOptions } from "../../shared/modelSettings";
import { resolveGgufLoadSettings } from "../../shared/resolveGgufLoadSettings";
import type { ComfyGraph } from "../comfy/comfyGraph";
export const buildGgufTextGraph = ({
  modelPath,
  prompt,
  maxTokens,
  options,
  mode
}: {
  modelPath: string;
  prompt: string;
  maxTokens: number;
  options?: GgufLoadOptions;
  mode: "direct_clean" | "subprocess";
}): ComfyGraph => {
  const { layers, context, batch, offloadCache, memoryMap } = options ?? {
    ...resolveGgufLoadSettings(),
    layers: -1
  };
  const config = JSON.stringify({
    model_path: modelPath,
    system_prompt:
      "Return only valid JSON after completing brief internal reasoning. The final answer's first character must be { and its last must be }.",
    n_ctx: context,
    n_batch: batch,
    n_ubatch: Math.min(batch, 1024),
    n_keep: 256,
    n_gpu_layers: layers,
    offload_kqv: offloadCache,
    type_k: 8,
    type_v: 8,
    flash_attn_type: 1,
    extra_llama_flash_attn: true,
    config_hash: JSON.stringify({
      modelPath,
      layers,
      context,
      batch,
      offloadCache,
      memoryMap
    }),
    use_mmap: memoryMap,
    max_tokens: Math.min(maxTokens, Math.floor(context / 2)),
    temperature: 0.1,
    top_p: 0.95,
    top_k: 40,
    min_p: 0.05,
    repeat_penalty: 1.05,
    enable_thinking: true,
    force_reasoning: true,
    speculative_enabled: true,
    speculative_type: 3,
    draft_n_max: 3,
    draft_p_min: 0,
    raw_mode: true,
    prompt_template:
      "<|im_start|>system\nReasoning effort is set to low. Keep your thinking brief and focused, moving directly to the conclusion without unnecessary elaboration.\n\n{system}<|im_end|>\n<|im_start|>user\n{images}{user}<|im_end|>\n<|im_start|>assistant\n<think>\n",
    stop: '["<|im_end|>"]',
    remove_thinking: true,
    force_mmproj: false,
    debug: false,
    verbose: false,
    force_gc_unload: true
  });
  const graph = {
    "1": {
      class_type: "PrimitiveStringMultiline",
      inputs: { value: config }
    },
    "2": {
      class_type: "SimpleQwenVLggufV2",
      inputs: {
        config_override: ["1", 0],
        model_preset: "None",
        system_preset: "None",
        user_prompt: prompt,
        seed: Math.floor(Math.random() * 2 ** 32),
        unload_all_models: true,
        mode,
        bypass: false
      }
    },
    "3": { class_type: "PreviewAny", inputs: { source: ["2", 0] } }
  };

  return graph;
};
