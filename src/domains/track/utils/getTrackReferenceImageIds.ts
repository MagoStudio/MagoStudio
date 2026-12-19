import { referenceFrameAssetIdsFromSources } from "@models/video/referenceFrameAssetIdsFromSources";
import { Layer } from "@schemas/layer";

import { getTrackRenderSettings } from "./getTrackRenderSettings";
import { getTrackSources } from "./getTrackSources";

export const getTrackReferenceImageIds = (
  track: Layer | undefined,
  sourceDraft?: Layer
): string[] => {
  const images = getTrackSources(track)?.images;
  if (images) return referenceFrameAssetIdsFromSources(images);
  const ids = getTrackRenderSettings(track)?.image_ids;
  if (Array.isArray(ids))
    return ids.filter((id): id is string => typeof id === "string");
  return (
    track?.data.draftReferenceImageIds ??
    (sourceDraft ? getTrackReferenceImageIds(sourceDraft) : [])
  );
};
