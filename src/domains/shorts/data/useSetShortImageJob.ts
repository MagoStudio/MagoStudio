import { ShortImageJob } from "@schemas/short";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { putShortImageJob } from "../api/putShortImageJob";

export const useSetShortImageJob = (
  projectId: string,
  { onError }: { onError: (error: unknown) => void }
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      assetId,
      job,
      subject
    }: {
      assetId: string;
      job: ShortImageJob;
      subject: string;
    }) => putShortImageJob({ projectId, assetId, job, subject }),
    onError,
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.shorts.byProjectId(projectId)
      })
  });
};
