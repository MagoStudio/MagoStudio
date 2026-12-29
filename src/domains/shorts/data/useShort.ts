import type { Short } from "@schemas/short";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { fetchShort } from "../api/fetchShort";
import { haveShortCastPicturesChanged } from "../utils/haveShortCastPicturesChanged";
import { resolveShortPollIntervalMs } from "../utils/resolveShortPollIntervalMs";

export const useShort = (
  projectId: string | undefined,
  { isPolledWhileBrowserTabHidden = false } = {}
) => {
  const queryClient = useQueryClient();
  const shortQueryKey = queryKeys.shorts.byProjectId(projectId);

  return useQuery({
    queryKey: shortQueryKey,
    queryFn: async () => {
      const previousShort = queryClient.getQueryData<Short>(shortQueryKey);
      const nextShort = await fetchShort(projectId!);
      const hasShortPipelineStatusChanged =
        previousShort !== undefined &&
        previousShort.pipeline.status !== nextShort.pipeline.status;
      if (hasShortPipelineStatusChanged) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.shorts.chatByProjectId(projectId)
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.projectSoundtrack.byProjectId(projectId)
        });
      }
      if (haveShortCastPicturesChanged(previousShort, nextShort)) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.projectState.byProjectId(projectId)
        });
      }
      return nextShort;
    },
    enabled: !!projectId,
    refetchInterval: (query) =>
      resolveShortPollIntervalMs({
        short: query.state.data,
        hasLatestShortCheckFailed: query.state.status === "error",
        isBrowserTabHidden: document.hidden
      }),
    refetchIntervalInBackground: isPolledWhileBrowserTabHidden
  });
};
