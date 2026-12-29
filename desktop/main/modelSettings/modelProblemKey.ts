import type { LocalModelType } from "../../shared/modelSettings";

const COMFY_TEXT_PROBLEM_KEY = "text:comfy";

export const modelProblemKey = (
  model: LocalModelType,
  usesLlama = false
): string =>
  model === "text"
    ? usesLlama
      ? "text:llama"
      : COMFY_TEXT_PROBLEM_KEY
    : model;
