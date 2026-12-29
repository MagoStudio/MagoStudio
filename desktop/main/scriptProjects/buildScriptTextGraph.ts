/* oxlint-disable eslint/no-magic-numbers -- sampling values tuned for the script text model */
import type { ComfyGraph } from "../comfy/comfyGraph";

const LOADER_NODE_ID = "1";
const GENERATE_NODE_ID = "2";
export const SCRIPT_TEXT_OUTPUT_NODE_ID = "3";

const SYSTEM_PROMPT = [
  "Reasoning effort is set to low. Keep your thinking brief and focused, moving directly to the conclusion without unnecessary elaboration.",
  "Return only valid JSON after completing brief internal reasoning. The final answer's first character must be { and its last must be }."
].join("\n\n");

const wrapInLowReasoningChatTemplate = (prompt: string) =>
  `<|im_start|>system\n${SYSTEM_PROMPT}<|im_end|>\n<|im_start|>user\n${prompt}<|im_end|>\n<|im_start|>assistant\n<think>\n`;

export const buildScriptTextGraph = ({
  modelFilename,
  prompt,
  maxTokens,
  seed
}: {
  modelFilename: string;
  prompt: string;
  maxTokens: number;
  seed: number;
}): ComfyGraph => ({
  [LOADER_NODE_ID]: {
    class_type: "CLIPLoader",
    inputs: { clip_name: modelFilename, type: "stable_diffusion" }
  },
  [GENERATE_NODE_ID]: {
    class_type: "TextGenerate",
    inputs: {
      clip: [LOADER_NODE_ID, 0],
      prompt: wrapInLowReasoningChatTemplate(prompt),
      max_length: maxTokens,
      sampling_mode: "on",
      "sampling_mode.temperature": 0.1,
      "sampling_mode.top_k": 40,
      "sampling_mode.top_p": 0.95,
      "sampling_mode.min_p": 0.05,
      "sampling_mode.repetition_penalty": 1.05,
      "sampling_mode.presence_penalty": 0,
      "sampling_mode.seed": seed,
      thinking: true,
      use_default_template: false,
      mtp: "auto"
    }
  },
  [SCRIPT_TEXT_OUTPUT_NODE_ID]: {
    class_type: "PreviewAny",
    inputs: { source: [GENERATE_NODE_ID, 0] }
  }
});
