type ActiveSheetRun = {
  planId: string;
  sheetTokens?: string[];
};

type Sources = {
  activeRuns: ActiveSheetRun[];
  planIdsReportingSheetTokens: ReadonlySet<string>;
  inProgressSheetTokens: Iterable<string>;
};

export const resolveRenderingSheetTokens = ({
  activeRuns,
  planIdsReportingSheetTokens,
  inProgressSheetTokens
}: Sources): Set<string> => {
  const sheetTokensAwaitingBackendReport = activeRuns
    .filter((run) => !planIdsReportingSheetTokens.has(run.planId))
    .flatMap((run) => run.sheetTokens ?? []);

  return new Set([
    ...sheetTokensAwaitingBackendReport,
    ...inProgressSheetTokens
  ]);
};
