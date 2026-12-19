import { useQueryClient } from "@tanstack/react-query";

import { buildShortVideoFileQueryOptions } from "./utils/buildShortVideoFileQueryOptions";
import { canDeviceSaveVideoToPhotosThroughShareSheet } from "./utils/canDeviceSaveVideoToPhotosThroughShareSheet";

export const useLoadShortVideoFileForShareSheet = () => {
  const queryClient = useQueryClient();
  return (videoUrl: string) => {
    if (!canDeviceSaveVideoToPhotosThroughShareSheet()) return;
    void queryClient.prefetchQuery(buildShortVideoFileQueryOptions(videoUrl));
  };
};
