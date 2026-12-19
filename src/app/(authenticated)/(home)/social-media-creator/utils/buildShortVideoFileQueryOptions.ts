import { fetchFileBypassingPlaybackCache } from "@app/utils/files/fetchFileBypassingPlaybackCache";

import { queryKeys } from "@/queryKeys";

const fetchShortVideoFile = async (videoUrl: string): Promise<Blob> => {
  const response = await fetchFileBypassingPlaybackCache(videoUrl);
  if (!response.ok) {
    throw new Error(`The video file could not load: ${response.status}`);
  }
  return response.blob();
};

export const buildShortVideoFileQueryOptions = (videoUrl: string) => ({
  queryKey: queryKeys.shortVideoFile.byVideoUrlIgnoringSignature(videoUrl),
  queryFn: () => fetchShortVideoFile(videoUrl),
  staleTime: Infinity,
  retry: false
});
