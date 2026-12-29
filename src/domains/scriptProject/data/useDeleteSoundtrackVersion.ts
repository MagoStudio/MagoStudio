import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  DeleteSoundtrackVersionRequest,
  deleteProjectSoundtrackVersion
} from "../api/deleteProjectSoundtrackVersion";

import { ScriptProjectMutationOptions } from "./scriptProjectMutationOptions";

export const useDeleteSoundtrackVersion = (
  options?: ScriptProjectMutationOptions<DeleteSoundtrackVersionRequest>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: DeleteSoundtrackVersionRequest) =>
      deleteProjectSoundtrackVersion(request),
    onSuccess: async (soundtrack, request) => {
      const soundtrackQueryKey = queryKeys.projectSoundtrack.byProjectId(
        request.projectId
      );
      await queryClient.cancelQueries({ queryKey: soundtrackQueryKey });
      queryClient.setQueryData(soundtrackQueryKey, soundtrack);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectCut.byProjectId(request.projectId)
      });
    },
    onError: options?.onError
  });
};
