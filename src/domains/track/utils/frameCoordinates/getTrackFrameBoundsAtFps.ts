import type { Layer } from "@schemas/layer";

import { getTimelineOffset } from "./getTimelineOffset";
import { getTrackFrameCountAtFps } from "./getTrackFrameCountAtFps";

export const getTrackFrameBoundsAtFps = (
  track: Layer,
  fps: number,
  lastShotFrame: number
) => {
  const offset = getTimelineOffset(track);
  const firstFrame = Math.min(lastShotFrame, Math.max(0, offset));
  const end = offset + getTrackFrameCountAtFps(track, fps);
  return {
    firstFrame,
    endFrameExclusive: Math.max(firstFrame, Math.min(lastShotFrame + 1, end))
  };
};
