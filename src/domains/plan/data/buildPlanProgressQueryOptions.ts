import { PlanSummary } from "@schemas/plan";
import { Query } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { fetchPlanProgress } from "../api/fetchPlanProgress";
import { ACTIVE_PLAN_STATUSES } from "../utils/planStatuses";

export const buildPlanProgressQueryOptions = (
  planId: string,
  pollIntervalMs: number
) => ({
  queryKey: queryKeys.planProgress.byId(planId),
  queryFn: () => fetchPlanProgress(planId),
  refetchInterval: (query: Query<PlanSummary>) => {
    const status = query.state.data?.status;
    if (status && !ACTIVE_PLAN_STATUSES.has(status)) return false;
    return pollIntervalMs;
  }
});
