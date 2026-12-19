import { PausedShotRun } from "./collectPausedShotRuns";

type ActiveShotRun = {
  planId: string;
  shotTimelineIds?: string[];
};

type Sources = {
  activeRuns: ActiveShotRun[];
  planIdsTrackedByBackend: ReadonlySet<string>;
  inProgressShotTimelineIds: Iterable<string>;
  failedShotTimelineIds: ReadonlySet<string>;
  pausedShotRuns: ReadonlyMap<string, PausedShotRun>;
};

export const resolveShotRenderStates = ({
  activeRuns,
  planIdsTrackedByBackend,
  inProgressShotTimelineIds,
  failedShotTimelineIds,
  pausedShotRuns
}: Sources) => {
  const shotTimelineIdsAwaitingBackendSteps = activeRuns
    .filter((run) => !planIdsTrackedByBackend.has(run.planId))
    .flatMap((run) => run.shotTimelineIds ?? []);

  const renderingShotTimelineIds = new Set([
    ...shotTimelineIdsAwaitingBackendSteps,
    ...inProgressShotTimelineIds
  ]);

  const failedAndNotRenderingShotTimelineIds = new Set(
    [...failedShotTimelineIds].filter((id) => !renderingShotTimelineIds.has(id))
  );

  const shownPausedShotRunEntries = [...pausedShotRuns].filter(
    ([id]) =>
      !renderingShotTimelineIds.has(id) &&
      !failedAndNotRenderingShotTimelineIds.has(id)
  );
  const shownPausedShotCountByRunId = new Map<string, number>();
  for (const [, pausedShotRun] of shownPausedShotRunEntries) {
    const runId = pausedShotRun.pausedRun.id;
    shownPausedShotCountByRunId.set(
      runId,
      (shownPausedShotCountByRunId.get(runId) ?? 0) + 1
    );
  }
  const pausedShotRunWithShownCountByRunId = new Map<string, PausedShotRun>();
  for (const [, pausedShotRun] of shownPausedShotRunEntries) {
    const runId = pausedShotRun.pausedRun.id;
    if (pausedShotRunWithShownCountByRunId.has(runId)) continue;
    pausedShotRunWithShownCountByRunId.set(runId, {
      ...pausedShotRun,
      pausedShotCountInRun: shownPausedShotCountByRunId.get(runId) ?? 0
    });
  }

  return {
    renderingShotTimelineIds,
    failedShotTimelineIds: failedAndNotRenderingShotTimelineIds,
    pausedShotRuns: new Map(
      shownPausedShotRunEntries.map(([id, pausedShotRun]) => [
        id,
        pausedShotRunWithShownCountByRunId.get(pausedShotRun.pausedRun.id) ??
          pausedShotRun
      ])
    )
  };
};
