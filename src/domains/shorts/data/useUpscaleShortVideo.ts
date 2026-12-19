import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postShortUpscale } from "../api/postShortUpscale";

export const useUpscaleShortVideo = (
  projectId: string,
  { onError }: { onError: (error: unknown) => void }
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => postShortUpscale(projectId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
    },
    onError,
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.shorts.byProjectId(projectId)
      })
  });
};
