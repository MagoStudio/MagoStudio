import type { LocalModelGroupId } from "./localModelGroups";

export const MINIMAX_H3_DRAFT_STEPS = 2;
export const MINIMAX_H3_TURBO_STEPS = 4;
export const MINIMAX_H3_HD_STEPS = 8;

export const MINIMAX_H3_STEP_LORA_STEPS = [
  MINIMAX_H3_DRAFT_STEPS,
  MINIMAX_H3_TURBO_STEPS,
  MINIMAX_H3_HD_STEPS
] as const;

export type MiniMaxH3StepLoraSteps =
  (typeof MINIMAX_H3_STEP_LORA_STEPS)[number];

export type MiniMaxH3StepLora = {
  loraFile: string;
  loraFileSha256: string;
  modelGroupId: LocalModelGroupId;
};

export const MINIMAX_H3_STEP_LORAS: Record<
  MiniMaxH3StepLoraSteps,
  MiniMaxH3StepLora
> = {
  [MINIMAX_H3_DRAFT_STEPS]: {
    // Mago's two-step draft uses Pika's compact Ref2VA adapter.
    loraFile: "pika_h3_flex_turbo_4step_ref2va_lite_r32.safetensors",
    loraFileSha256:
      "c9482ccfffd2580b57a0b994035a94379afa97bc97dc0b05b5753e8ab906b9bd",
    modelGroupId: "minimal"
  },
  [MINIMAX_H3_TURBO_STEPS]: {
    loraFile: "pika_h3_flex_turbo_4step_ref2va.safetensors",
    loraFileSha256:
      "7f4ddf47ab9966059d9d3f886603f00ee44c0e309e71edf585ac7cbc33af2ee5",
    modelGroupId: "minimal"
  },
  [MINIMAX_H3_HD_STEPS]: {
    loraFile: "pika_h3_flex_turbo_8step_hd_ref2va.safetensors",
    loraFileSha256:
      "dfe46d972408d1094053ff1f30c720bf16176ec334962009767ab0fff29e6de2",
    modelGroupId: "minimal"
  }
};

export const MINIMAX_H3_QUALITIES = [
  "hd",
  "turbo",
  "draft",
  "medium",
  "high"
] as const;

export type MiniMaxH3Quality = (typeof MINIMAX_H3_QUALITIES)[number];

const LEGACY_MEDIUM_QUALITY = "medium";

export const resolveMiniMaxH3QualitySteps = (
  value: unknown
): MiniMaxH3StepLoraSteps => {
  if (value === "draft") return MINIMAX_H3_DRAFT_STEPS;
  if (value === "turbo" || value === LEGACY_MEDIUM_QUALITY)
    return MINIMAX_H3_TURBO_STEPS;
  return MINIMAX_H3_HD_STEPS;
};
