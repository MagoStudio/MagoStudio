import { saveVideoThroughShareSheetOrDownload } from "@hooks/files/utils/saveVideoThroughShareSheetOrDownload";
import { useQueryClient } from "@tanstack/react-query";

import { buildShortVideoFileQueryOptions } from "./utils/buildShortVideoFileQueryOptions";
import { canDeviceSaveVideoToPhotosThroughShareSheet } from "./utils/canDeviceSaveVideoToPhotosThroughShareSheet";

export const useSaveShortVideoThroughShareSheetOrDownload = () => {
  const queryClient = useQueryClient();
  return async ({
    videoUrl,
    filename
  }: {
    videoUrl: string;
    filename: string;
  }) => {
    const shortVideoFileQueryOptions =
      buildShortVideoFileQueryOptions(videoUrl);
    const loadedVideoBlob = queryClient.getQueryData<Blob>(
      shortVideoFileQueryOptions.queryKey
    );
    const hasVideoFileFailedToLoad =
      queryClient.getQueryState(shortVideoFileQueryOptions.queryKey)?.status ===
      "error";
    const mustLoadVideoFileBeforeShareSheet =
      canDeviceSaveVideoToPhotosThroughShareSheet() &&
      loadedVideoBlob === undefined &&
      !hasVideoFileFailedToLoad;

    if (mustLoadVideoFileBeforeShareSheet) {
      await queryClient.prefetchQuery(shortVideoFileQueryOptions);
      return;
    }

    await saveVideoThroughShareSheetOrDownload({
      videoUrl,
      filename,
      fetchVideoBlob: async () => loadedVideoBlob ?? null
    });
  };
};
