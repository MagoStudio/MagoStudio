import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  PinSoundtrackVersionRequest,
  putProjectSoundtrackPin
} from "../api/putProjectSoundtrackPin";

import { ScriptProjectMutationOptions } from "./scriptProjectMutationOptions";

export const usePinSoundtrackVersion = (
  options?: ScriptProjectMutationOptions<PinSoundtrackVersionRequest>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: PinSoundtrackVersionRequest) =>
      putProjectSoundtrackPin(request),
    onSuccess: (soundtrack, request) => {
      queryClient.setQueryData(
        queryKeys.projectSoundtrack.byProjectId(request.projectId),
        soundtrack
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectCut.byProjectId(request.projectId)
      });
    },
    onError: options?.onError
  });
};
