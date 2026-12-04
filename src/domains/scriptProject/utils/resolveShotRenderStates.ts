type ActiveShotRun = {
  planId: string;
  shotTimelineIds?: string[];
};

type Sources = {
  activeRuns: ActiveShotRun[];
  planIdsTrackedByBackend: ReadonlySet<string>;
  inProgressShotTimelineIds: Iterable<string>;
  failedShotTimelineIds: ReadonlySet<string>;
};

export const resolveShotRenderStates = ({
  activeRuns,
  planIdsTrackedByBackend,
  inProgressShotTimelineIds,
  failedShotTimelineIds
}: Sources) => {
  const shotTimelineIdsAwaitingBackendSteps = activeRuns
    .filter((run) => !planIdsTrackedByBackend.has(run.planId))
    .flatMap((run) => run.shotTimelineIds ?? []);

  const renderingShotTimelineIds = new Set([
    ...shotTimelineIdsAwaitingBackendSteps,
    ...inProgressShotTimelineIds
  ]);

  return {
    renderingShotTimelineIds,
    failedShotTimelineIds: new Set(
      [...failedShotTimelineIds].filter(
        (id) => !renderingShotTimelineIds.has(id)
      )
    )
  };
};
