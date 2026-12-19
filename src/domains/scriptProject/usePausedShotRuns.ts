import { useBulkRendersRunsForProject } from "@domains/bulkRendersRun/useBulkRendersRuns";
import { useBulkRendersRunStepsForRuns } from "@domains/bulkRendersRun/useBulkRendersRunStepsForRuns";

import { PLAN_STEPS_POLL_INTERVAL_MS } from "./constants";
import {
  collectPausedShotRuns,
  PausedShotRun
} from "./utils/collectPausedShotRuns";

export const usePausedShotRuns = (
  projectId: string | undefined
): Map<string, PausedShotRun> => {
  const { data: projectPlans } = useBulkRendersRunsForProject(projectId);

  const pausedPlans = (projectPlans ?? []).filter(
    (plan) => plan.status === "PAUSED"
  );

  const stepsPerPausedPlan = useBulkRendersRunStepsForRuns(
    pausedPlans.map((plan) => ({ bulkRunId: plan.id, isRunActive: true })),
    PLAN_STEPS_POLL_INTERVAL_MS
  );

  return collectPausedShotRuns(
    pausedPlans.map((plan, planIndex) => ({
      run: plan,
      steps: stepsPerPausedPlan[planIndex]
    }))
  );
};
