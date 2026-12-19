import { ShotGenerateResult } from "@schemas/scriptProject";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  GenerateProjectShotsRequest,
  postGenerateProjectShots
} from "../api/postGenerateProjectShots";

export const useGenerateProjectShots = (options: {
  onSuccess: (result: ShotGenerateResult) => void;
  onError: (error: unknown, request: GenerateProjectShotsRequest) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: GenerateProjectShotsRequest) =>
      postGenerateProjectShots(request),
    onSuccess: (result, request) => {
      if (request.isDryRun) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectState.byProjectId(request.projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectCut.byProjectId(request.projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRuns.byProjectId(request.projectId)
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
      options.onSuccess(result);
    },
    onError: options.onError
  });
};
