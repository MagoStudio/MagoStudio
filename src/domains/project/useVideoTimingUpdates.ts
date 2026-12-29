import { useMountEffect } from "@hooks/useMountEffect";
import type { QueryClient } from "@tanstack/react-query";
import { debounce } from "lodash";

import { queryKeys } from "@/queryKeys";

const QUEUE_REFRESH_DELAY_MS = 250;
const MAX_QUEUE_WAIT_MS = 2000;

export const useVideoTimingUpdates = (queryClient: QueryClient) => {
  useMountEffect(() => {
    const refreshQueue = debounce(
      () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.queue.all });
      },
      QUEUE_REFRESH_DELAY_MS,
      { maxWait: MAX_QUEUE_WAIT_MS }
    );
    const unsubscribe = window.mago?.imageRenders?.onVideoTimingMeasured?.(
      (projectId, assetId) => {
        for (const queryKey of [
          queryKeys.project.byId(projectId),
          queryKeys.videoAsset.byId(assetId)
        ]) {
          void queryClient.invalidateQueries({ queryKey, refetchType: "all" });
        }
        refreshQueue();
      }
    );
    return () => {
      unsubscribe?.();
      refreshQueue.cancel();
    };
  });
};
