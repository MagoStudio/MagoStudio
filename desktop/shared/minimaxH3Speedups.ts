import {
  findFilenameIgnoringCase,
  modelBasename
} from "./findFilenameIgnoringCase";
import { MINIMAX_H3_STEP_LORAS } from "./minimaxH3StepLoras";

export const MINIMAX_H3_SPEEDUPS = {
  pika_flex_2_step: { steps: 2, filename: MINIMAX_H3_STEP_LORAS[2].loraFile },
  pika_flex_4_step: { steps: 4, filename: MINIMAX_H3_STEP_LORAS[4].loraFile },
  pika_flex_8_step: { steps: 8, filename: MINIMAX_H3_STEP_LORAS[8].loraFile },
  minimax_turbo_4_step: {
    steps: 4,
    filename: "minimax_h3_ref2v_turbo_4step_v0.1_comfyui_bf16.safetensors"
  },
  pdd_acc_8_step: {
    steps: 8,
    filename: "MiniMax-H3-Ref2VA-Acc-8Step.safetensors"
  }
} as const;

const turboFilename = MINIMAX_H3_SPEEDUPS.minimax_turbo_4_step.filename;
const pddFilename = MINIMAX_H3_SPEEDUPS.pdd_acc_8_step.filename;
export const LEGACY_H3_SPEEDUP_DOWNLOADS = new Map<
  string,
  { url: string; sha256: string }
>([
  [
    turboFilename,
    {
      url: `https://huggingface.co/Comfy-Org/MiniMax-H3/resolve/main/loras/${turboFilename}`,
      sha256: "5b9ab5ade15d0775676d01a907268a69a1468dc6033b3b0d3ded5502f3ebb84c"
    }
  ],
  [
    pddFilename,
    {
      url: `https://huggingface.co/alibaba-pai/MiniMax-H3-Acc-LoRAs/resolve/main/${pddFilename}`,
      sha256: "111c82e669f6e20e628228172edf39395f1a9fc3ad049793895e542c0f55b18c"
    }
  ]
]);

export type MiniMaxH3Speedup = keyof typeof MINIMAX_H3_SPEEDUPS;
export const MINIMAX_H3_SPEEDUP_IDS = Object.keys(
  MINIMAX_H3_SPEEDUPS
) as MiniMaxH3Speedup[];
export const isDeprecatedH3Speedup = (id: MiniMaxH3Speedup) =>
  !id.startsWith("pika_flex_");
export const findMiniMaxH3Speedup = (filename: string) =>
  MINIMAX_H3_SPEEDUP_IDS.find(
    (id) =>
      MINIMAX_H3_SPEEDUPS[id].filename.toLowerCase() ===
      modelBasename(filename).toLowerCase()
  );

const LEGACY_FAST_STEPS = 3;

export const resolveMiniMaxH3Speedup = (
  id: unknown,
  oldSteps?: unknown
): MiniMaxH3Speedup => {
  if (typeof id === "string" && Object.hasOwn(MINIMAX_H3_SPEEDUPS, id))
    return id as MiniMaxH3Speedup;
  switch (oldSteps) {
    case MINIMAX_H3_SPEEDUPS.pika_flex_2_step.steps:
      return "pika_flex_2_step";
    case LEGACY_FAST_STEPS:
    case MINIMAX_H3_SPEEDUPS.minimax_turbo_4_step.steps:
      return "minimax_turbo_4_step";
    case MINIMAX_H3_SPEEDUPS.pdd_acc_8_step.steps:
      return "pdd_acc_8_step";
    default:
      return "pika_flex_8_step";
  }
};

export const savedSceneSpeedup = (
  settings?: { local_h3_speedup?: unknown; local_h3_steps?: unknown } | null
) => {
  const id = settings?.local_h3_speedup,
    steps = settings?.local_h3_steps;
  return id === "model_settings" || (id == null && steps == null)
    ? undefined
    : resolveMiniMaxH3Speedup(id, steps);
};

export const timelineSpeedup = (
  quality: unknown
): MiniMaxH3Speedup | undefined => {
  switch (quality) {
    case "hd":
      return "pika_flex_8_step";
    case "turbo":
      return "pika_flex_4_step";
    case "draft":
      return "pika_flex_2_step";
    case "high":
      return "pdd_acc_8_step";
    case "medium":
      return "minimax_turbo_4_step";
  }
};

export const configuredMiniMaxSpeedup = (
  filename: string,
  pddFilename?: string
): MiniMaxH3Speedup => {
  if (pddFilename && findFilenameIgnoringCase([filename], pddFilename))
    return "pdd_acc_8_step";
  // Preserve the step count of an explicitly bound pre-Lite draft file.
  if (
    modelBasename(filename).toLowerCase() ===
    "pika_h3_flex_turbo_2step_draft_ref2va.safetensors"
  )
    return "pika_flex_2_step";
  return findMiniMaxH3Speedup(filename) ?? "pika_flex_8_step";
};
