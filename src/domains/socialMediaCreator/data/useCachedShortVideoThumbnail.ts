import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { queryKeys } from "@/queryKeys";

import { getCachedShortFileBlob } from "../utils/getCachedShortFileBlob";

const THUMBNAIL_LOAD_RETRY_COUNT = 2;
const FIRST_THUMBNAIL_ATTEMPT = "first-attempt";

export const useCachedShortVideoThumbnail = ({
  assetId,
  thumbnailUrl,
  isThumbnailNeeded
}: {
  assetId: string;
  thumbnailUrl: string | null;
  isThumbnailNeeded: boolean;
}) => {
  const [thumbnailUrlThatFailed, setThumbnailUrlThatFailed] = useState<
    string | null
  >(null);
  const hasCurrentThumbnailLinkFailed =
    thumbnailUrl !== null && thumbnailUrl === thumbnailUrlThatFailed;
  const thumbnailAttempt =
    thumbnailUrlThatFailed === null
      ? FIRST_THUMBNAIL_ATTEMPT
      : (thumbnailUrl ?? FIRST_THUMBNAIL_ATTEMPT);
  const { data: thumbnailObjectUrl, isError: hasThumbnailAttemptFailed } =
    useQuery({
      queryKey: queryKeys.cachedShortFile.thumbnailByAssetId(
        assetId,
        thumbnailAttempt
      ),
      queryFn: async () =>
        URL.createObjectURL(
          await getCachedShortFileBlob({
            cacheType: "image",
            cacheKey: `short-thumbnail-${assetId}`,
            fileUrl: thumbnailUrl ?? ""
          })
        ),
      enabled:
        isThumbnailNeeded &&
        thumbnailUrl !== null &&
        !hasCurrentThumbnailLinkFailed,
      staleTime: Infinity,
      gcTime: Infinity,
      retry: THUMBNAIL_LOAD_RETRY_COUNT
    });
  if (hasThumbnailAttemptFailed && !hasCurrentThumbnailLinkFailed)
    setThumbnailUrlThatFailed(thumbnailUrl);

  return {
    thumbnailObjectUrl: hasCurrentThumbnailLinkFailed
      ? undefined
      : thumbnailObjectUrl,
    hasThumbnailFailedToLoad: hasCurrentThumbnailLinkFailed,
    markThumbnailUnshowable: () => setThumbnailUrlThatFailed(thumbnailUrl)
  };
};
