import { ShortGate } from "@schemas/short";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postShortContinue } from "../api/postShortContinue";

export const useContinueShort = (
  projectId: string,
  { onError }: { onError: (error: unknown) => void }
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (gate: Exclude<ShortGate, "assets">) =>
      postShortContinue({ projectId, gate }),
    onError,
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.shorts.byProjectId(projectId)
      })
  });
};
