import { getTrackDuration } from "@domains/track/utils/getTrackDuration";
import { isTrackRenderFailedOrCancelled } from "@domains/track/utils/isTrackRenderFailedOrCancelled";
import { Layer } from "@schemas/layer";

const DEFAULT_SHOT_MAX_FRAMES = 0;

export const resolveShotMaxFrames = ({
  videoTrack,
  tracks
}: {
  videoTrack: Layer | undefined;
  tracks: Layer[];
}): number => {
  if (videoTrack) {
    return getTrackDuration(videoTrack) || DEFAULT_SHOT_MAX_FRAMES;
  }
  const takesWithAVideoOrStillGenerating = tracks.filter(
    (take) => !isTrackRenderFailedOrCancelled(take)
  );
  return Math.max(
    DEFAULT_SHOT_MAX_FRAMES,
    ...takesWithAVideoOrStillGenerating.map(
      (take) => getTrackDuration(take) ?? DEFAULT_SHOT_MAX_FRAMES
    )
  );
};
