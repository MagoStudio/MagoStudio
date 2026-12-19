import { useQueries } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  FetchedReferenceAudioClip,
  getReferenceAudioClip
} from "../api/getReferenceAudioClip";
import { shouldPollReferenceAudioClip } from "../utils/shouldPollReferenceAudioClip";
import {
  ReferenceAudioClip,
  toReferenceAudioClip
} from "../utils/toReferenceAudioClip";

export const REFERENCE_AUDIO_CLIP_POLL_INTERVAL_MS = 2000;

export const useReferenceAudioClips = ({
  assetIds,
  uploadingFileNameByAssetId
}: {
  assetIds: string[];
  uploadingFileNameByAssetId: ReadonlyMap<string, string>;
}): ReferenceAudioClip[] =>
  useQueries({
    queries: assetIds.map((assetId) => ({
      queryKey: queryKeys.referenceAudioClip.byId(assetId),
      queryFn: () => getReferenceAudioClip(assetId),
      refetchInterval: (query: {
        state: { data: FetchedReferenceAudioClip | undefined };
      }) =>
        shouldPollReferenceAudioClip({
          fetchedClip: query.state.data,
          isUploadInProgress: uploadingFileNameByAssetId.has(assetId)
        })
          ? REFERENCE_AUDIO_CLIP_POLL_INTERVAL_MS
          : false
    })),
    combine: (results) =>
      results.map((result, index) => {
        const assetId = assetIds[index] ?? "";
        return toReferenceAudioClip({
          assetId,
          fetchedClip: result.data,
          hasFetchFailed: result.isError,
          uploadingFileName: uploadingFileNameByAssetId.get(assetId)
        });
      })
  });
