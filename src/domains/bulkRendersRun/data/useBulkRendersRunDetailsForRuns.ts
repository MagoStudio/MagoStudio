import { BulkRendersRunDetail } from "@schemas/bulkRendersRun";
import { useQueries } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { fetchBulkRendersRunDetail } from "../api/fetchBulkRendersRunDetail";

export const useBulkRendersRunDetailsForRuns = (
  bulkRunIds: string[]
): (BulkRendersRunDetail | undefined)[] => {
  const detailQueries = useQueries({
    queries: bulkRunIds.map((bulkRunId) => ({
      queryKey: queryKeys.bulkRendersRunDetail.byRunId(bulkRunId),
      queryFn: () => fetchBulkRendersRunDetail(bulkRunId),
      staleTime: Infinity
    }))
  });

  return detailQueries.map((detailQuery) => detailQuery.data);
};
