import { useMutationState } from "@tanstack/react-query";

import {
  CANCEL_BULK_RENDERS_RUN_MUTATION_KEY,
  CancelBulkRendersRunInput
} from "./data/useCancelBulkRendersRun";

export const useIsBulkRendersRunCancelling = (bulkRunId: string): boolean => {
  const pendingCancelRequests = useMutationState({
    filters: {
      mutationKey: CANCEL_BULK_RENDERS_RUN_MUTATION_KEY,
      status: "pending"
    },
    select: (mutation) =>
      mutation.state.variables as CancelBulkRendersRunInput | undefined
  });

  return pendingCancelRequests.some(
    (request) => request?.bulkRunId === bulkRunId
  );
};
