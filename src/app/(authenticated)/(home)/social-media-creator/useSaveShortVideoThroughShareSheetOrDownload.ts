import { useReportShortVideoDownload } from "@domains/shorts/useReportShortVideoDownload";
import { saveVideoThroughShareSheetOrDownload } from "@hooks/files/utils/saveVideoThroughShareSheetOrDownload";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { useQueryClient } from "@tanstack/react-query";

import { buildShortVideoFileQueryOptions } from "./utils/buildShortVideoFileQueryOptions";
import { canDeviceSaveVideoToPhotosThroughShareSheet } from "./utils/canDeviceSaveVideoToPhotosThroughShareSheet";

export const useSaveShortVideoThroughShareSheetOrDownload = () => {
  const queryClient = useQueryClient();
  const { mutate: reportShortVideoDownload } = useReportShortVideoDownload();
  return async ({
    shortId,
    isShortLocal,
    assetId,
    videoUrl,
    filename
  }: {
    shortId: string | undefined;
    isShortLocal: boolean;
    assetId: string;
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

    const { wasVideoSaved } = await saveVideoThroughShareSheetOrDownload({
      videoUrl,
      filename,
      fetchVideoBlob: async () => loadedVideoBlob ?? null
    });
    if (!wasVideoSaved || isShortLocal) return;
    trackingUtils.storiesActions.videoDownload({
      project_id: shortId,
      is_guest: false,
      asset_id: assetId
    });
    if (shortId !== undefined)
      reportShortVideoDownload({ projectId: shortId, assetId });
  };
};
