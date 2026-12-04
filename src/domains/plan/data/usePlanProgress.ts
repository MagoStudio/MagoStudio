import { useQuery } from "@tanstack/react-query";

import { buildPlanProgressQueryOptions } from "./buildPlanProgressQueryOptions";

const ACTIVE_POLL_INTERVAL_MS = 10000;

export const usePlanProgress = (
  planId: string,
  pollIntervalMs: number = ACTIVE_POLL_INTERVAL_MS
) => {
  return useQuery({
    ...buildPlanProgressQueryOptions(planId, pollIntervalMs),
    enabled: !!planId
  });
};
