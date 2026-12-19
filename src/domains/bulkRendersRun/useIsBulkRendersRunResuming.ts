import { useMutationState } from "@tanstack/react-query";

import {
  RESUME_BULK_RENDERS_RUN_MUTATION_KEY,
  ResumeBulkRendersRunInput
} from "./data/useResumeBulkRendersRun";

export const useIsBulkRendersRunResuming = (bulkRunId: string): boolean => {
  const pendingResumeRequests = useMutationState({
    filters: {
      mutationKey: RESUME_BULK_RENDERS_RUN_MUTATION_KEY,
      status: "pending"
    },
    select: (mutation) =>
      mutation.state.variables as ResumeBulkRendersRunInput | undefined
  });

  return pendingResumeRequests.some(
    (request) => request?.bulkRunId === bulkRunId
  );
};
