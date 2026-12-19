import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postBulkRendersRunResume } from "../api/postBulkRendersRunResume";

export interface ResumeBulkRendersRunInput {
  bulkRunId: string;
  projectId: string | undefined;
}

export const RESUME_BULK_RENDERS_RUN_MUTATION_KEY = [
  "resumeBulkRendersRun"
] as const;

export const useResumeBulkRendersRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: RESUME_BULK_RENDERS_RUN_MUTATION_KEY,
    mutationFn: ({ bulkRunId }: ResumeBulkRendersRunInput) =>
      postBulkRendersRunResume(bulkRunId),
    onSuccess: (_resumedRun, { bulkRunId, projectId }) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRunProgress.byRunId(bulkRunId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRunSteps.byRunId(bulkRunId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRuns.everyProject()
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRuns.byProjectId(projectId)
      });
    }
  });
};
