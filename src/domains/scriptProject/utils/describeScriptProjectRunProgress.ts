import { isPlanPausedForInsufficientBalance } from "@domains/plan/utils/isPlanPausedForInsufficientBalance";
import { PlanStep, PlanSummary, ToolName } from "@schemas/plan";

import { isPlanRunFailed } from "./isPlanRunFailed";
import { isPlanRunFinished } from "./isPlanRunFinished";

type PlanProgress = {
  isError: boolean;
  progress:
    | (Pick<PlanSummary, "status" | "error"> & {
        current_step?: Pick<PlanStep, "tool_name"> | null;
      })
    | undefined;
};

export type ScriptProjectRunProgress = {
  hasRunFinished: boolean;
  hasRunFailed: boolean;
  hasRunSettled: boolean;
  hasRunProgressErrored: boolean;
  isRunPausedForInsufficientCredits: boolean;
  runCurrentStepToolName: ToolName | null;
};

export const describeScriptProjectRunProgress = ({
  mainPlan,
  followUpPlans
}: {
  mainPlan: PlanProgress | undefined;
  followUpPlans: PlanProgress[];
}): ScriptProjectRunProgress => {
  const haveFollowUpPlansSettled = followUpPlans.every(
    ({ isError, progress }) => isError || isPlanRunFinished(progress?.status)
  );
  const hasMainPlanFinished = isPlanRunFinished(mainPlan?.progress?.status);
  const hasRunProgressErrored = mainPlan?.isError ?? false;
  const isRunPausedForInsufficientCredits = isPlanPausedForInsufficientBalance(
    mainPlan?.progress
  );

  return {
    hasRunFinished:
      hasMainPlanFinished &&
      !isRunPausedForInsufficientCredits &&
      haveFollowUpPlansSettled,
    hasRunFailed:
      isPlanRunFailed(mainPlan?.progress?.status) ||
      followUpPlans.some(({ progress }) => isPlanRunFailed(progress?.status)),
    hasRunSettled:
      (hasMainPlanFinished ||
        hasRunProgressErrored ||
        isRunPausedForInsufficientCredits) &&
      haveFollowUpPlansSettled,
    hasRunProgressErrored,
    isRunPausedForInsufficientCredits,
    runCurrentStepToolName: mainPlan?.progress?.current_step?.tool_name ?? null
  };
};
