import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postShortApprove } from "../api/postShortApprove";

export const useApproveShortRender = (projectId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => postShortApprove(projectId),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.shorts.byProjectId(projectId)
      })
  });
};
