import { cacheGet } from "@domains/asset/utils/cacheStorage";
import { useMountEffect } from "@hooks/useMountEffect";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { queryKeys } from "@/queryKeys";

import { getCachedShortFileBlob } from "../utils/getCachedShortFileBlob";

export const useShortVideoFileFromCacheWhileMounted = ({
  assetId,
  signedVideoUrl
}: {
  assetId: string;
  signedVideoUrl: string;
}) => {
  const queryClient = useQueryClient();
  const [cachedVideoObjectUrl, setCachedVideoObjectUrl] = useState<
    string | null | undefined
  >(undefined);
  const [videoFileSizeBytes, setVideoFileSizeBytes] = useState<number | null>(
    null
  );

  const downloadVideoFileIntoCache = () =>
    queryClient
      .fetchQuery({
        queryKey: queryKeys.cachedShortFile.videoDownloadByAssetId(assetId),
        queryFn: async () => {
          const videoFileBlob = await getCachedShortFileBlob({
            cacheType: "video",
            cacheKey: assetId,
            fileUrl: signedVideoUrl
          });
          return videoFileBlob.size;
        },
        staleTime: Infinity
      })
      .catch((err: unknown) => {
        console.warn("The video could not be cached:", err);
        return null;
      });

  useMountEffect(() => {
    let hasUnmounted = false;
    let createdVideoObjectUrl: string | null = null;
    void cacheGet("video", assetId).then((cachedVideoBlob) => {
      if (hasUnmounted) return;
      const isVideoFileCached = Boolean(cachedVideoBlob?.size);
      if (cachedVideoBlob && isVideoFileCached)
        createdVideoObjectUrl = URL.createObjectURL(cachedVideoBlob);
      setCachedVideoObjectUrl(createdVideoObjectUrl);
      if (cachedVideoBlob && isVideoFileCached) {
        setVideoFileSizeBytes(cachedVideoBlob.size);
        return;
      }
      void downloadVideoFileIntoCache().then((downloadedFileSizeBytes) => {
        if (!hasUnmounted) setVideoFileSizeBytes(downloadedFileSizeBytes);
      });
    });
    return () => {
      hasUnmounted = true;
      if (createdVideoObjectUrl) URL.revokeObjectURL(createdVideoObjectUrl);
    };
  });

  return { cachedVideoObjectUrl, videoFileSizeBytes };
};
