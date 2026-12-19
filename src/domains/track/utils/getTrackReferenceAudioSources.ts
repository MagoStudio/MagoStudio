import { SourceAudio } from "@domains/renders/types";
import { Layer } from "@schemas/layer";

import { getTrackSources } from "./getTrackSources";

const toReferenceAudioSource = (assetId: string): SourceAudio => ({
  asset_id: assetId,
  type: "reference_audio"
});

export const getTrackReferenceAudioSources = (
  track: Layer | undefined,
  sourceDraft?: Layer
): SourceAudio[] => {
  const audios = getTrackSources(track)?.audios;
  if (audios) return audios;
  const draftReferenceAudioAssetIds = track?.data.draftReferenceAudioAssetIds;
  if (draftReferenceAudioAssetIds)
    return draftReferenceAudioAssetIds.map(toReferenceAudioSource);
  return sourceDraft ? getTrackReferenceAudioSources(sourceDraft) : [];
};
