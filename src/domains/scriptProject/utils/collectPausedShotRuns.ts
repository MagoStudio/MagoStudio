import { BulkRendersRun, BulkRendersRunStep } from "@schemas/bulkRendersRun";

import { collectInProgressTimelineIds } from "./collectInProgressTimelineIds";
import { isRunPausedForInsufficientBalance } from "./isRunPausedForInsufficientBalance";

export type PausedShotRun = {
  pausedRun: BulkRendersRun;
  isRunPausedForInsufficientBalance: boolean;
  pausedShotCountInRun: number;
};

type PausedRunWithSteps = {
  run: BulkRendersRun;
  steps: BulkRendersRunStep[];
};

export const collectPausedShotRuns = (
  pausedRunsWithSteps: PausedRunWithSteps[]
): Map<string, PausedShotRun> => {
  const pausedShotRunByTimelineId = new Map<string, PausedShotRun>();

  for (const { run, steps } of pausedRunsWithSteps) {
    if (run.status !== "PAUSED") continue;
    const pausedTimelineIds = collectInProgressTimelineIds(steps);
    const pausedShotRun: PausedShotRun = {
      pausedRun: run,
      isRunPausedForInsufficientBalance: isRunPausedForInsufficientBalance(run),
      pausedShotCountInRun: pausedTimelineIds.size
    };
    for (const timelineId of pausedTimelineIds) {
      pausedShotRunByTimelineId.set(timelineId, pausedShotRun);
    }
  }

  return pausedShotRunByTimelineId;
};
