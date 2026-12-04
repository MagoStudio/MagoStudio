import { PlanSummary } from "@schemas/plan";
import { useQueries } from "@tanstack/react-query";

import { buildPlanProgressQueryOptions } from "./buildPlanProgressQueryOptions";

export interface PlanProgressResult {
  isError: boolean;
  progress: PlanSummary | undefined;
}

export const usePlansProgress = (
  planIds: string[],
  pollIntervalMs: number
): PlanProgressResult[] => {
  const progressQueries = useQueries({
    queries: planIds.map((planId) =>
      buildPlanProgressQueryOptions(planId, pollIntervalMs)
    )
  });

  return progressQueries.map((progressQuery) => ({
    isError: progressQuery.isError,
    progress: progressQuery.data
  }));
};
