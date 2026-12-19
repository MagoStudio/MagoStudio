import { useQueries } from "@tanstack/react-query";

import { buildShortVideoFileQueryOptions } from "./utils/buildShortVideoFileQueryOptions";
import { canDeviceSaveVideoToPhotosThroughShareSheet } from "./utils/canDeviceSaveVideoToPhotosThroughShareSheet";

export const useShortVideoFilesLoadedForShareSheet = (videoUrls: string[]) => {
  const loadedVideoUrls = useQueries({
    queries: videoUrls.map((videoUrl) => ({
      ...buildShortVideoFileQueryOptions(videoUrl),
      enabled: false
    })),
    combine: (results) =>
      videoUrls.filter((_videoUrl, index) => results[index]?.data !== undefined)
  });
  return (videoUrl: string) =>
    loadedVideoUrls.includes(videoUrl) &&
    canDeviceSaveVideoToPhotosThroughShareSheet();
};
