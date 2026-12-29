import type { ScriptSetupStatus } from "../../../../../desktop/shared/contracts";
import { isNodeRequirementMet } from "../../../../../desktop/shared/isNodeRequirementMet";
import {
  type MiniMaxH3Speedup,
  MINIMAX_H3_SPEEDUPS
} from "../../../../../desktop/shared/minimaxH3Speedups";
import {
  MINIMAX_H3_HD_STEPS,
  MINIMAX_H3_STEP_LORAS,
  type MiniMaxH3StepLoraSteps
} from "../../../../../desktop/shared/minimaxH3StepLoras";

export const isLocalShotsSetupReady = (
  setupStatus: Pick<ScriptSetupStatus, "ready" | "optionalStepLoras"> &
    Partial<
      Pick<
        ScriptSetupStatus,
        "nodes" | "models" | "legacySpeedups" | "configuredSpeedup"
      >
    >,
  steps: MiniMaxH3StepLoraSteps | MiniMaxH3Speedup | "model_settings"
) => {
  if (steps === "model_settings")
    return setupStatus.configuredSpeedup?.ready ?? setupStatus.ready;
  const filename =
    typeof steps === "string"
      ? MINIMAX_H3_SPEEDUPS[steps].filename
      : MINIMAX_H3_STEP_LORAS[steps].loraFile;
  const hdFilename = MINIMAX_H3_STEP_LORAS[MINIMAX_H3_HD_STEPS].loraFile;
  if (filename === hdFilename) return setupStatus.ready;
  const speedupInstalled = [
    ...setupStatus.optionalStepLoras,
    ...(setupStatus.legacySpeedups ?? [])
  ].some((item) => item.name === filename && item.status === "installed");
  if (!speedupInstalled || setupStatus.ready) return speedupInstalled;
  // The default setup includes the HD LoRA. Another preset replaces it.
  return (
    !!setupStatus.models?.every(
      (item) => item.name === hdFilename || item.status === "installed"
    ) &&
    !!setupStatus.nodes?.every(
      (item) =>
        isNodeRequirementMet(item) ||
        (steps === "pdd_acc_8_step" &&
          ["BasicScheduler", "LoraLoaderModelOnly"].includes(item.name))
    )
  );
};
