import { ProjectSoundtrack } from "@schemas/scriptProject";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  ComposeSoundtrackRequest,
  postProjectSoundtrack
} from "../api/postProjectSoundtrack";
import { withSoundtrackVersionAdded } from "../utils/withSoundtrackVersionAdded";

import { ScriptProjectMutationOptions } from "./scriptProjectMutationOptions";

export const useComposeSoundtrack = (
  options?: ScriptProjectMutationOptions<ComposeSoundtrackRequest>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ComposeSoundtrackRequest) =>
      postProjectSoundtrack(request),
    onSuccess: ({ version }, request) => {
      const soundtrackQueryKey = queryKeys.projectSoundtrack.byProjectId(
        request.projectId
      );
      queryClient.setQueryData<ProjectSoundtrack>(
        soundtrackQueryKey,
        (soundtrack) =>
          soundtrack && withSoundtrackVersionAdded(soundtrack, version)
      );
      void queryClient.invalidateQueries({ queryKey: soundtrackQueryKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
    },
    onError: options?.onError
  });
};
