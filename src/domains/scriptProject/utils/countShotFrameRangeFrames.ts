import {
  SHOT_RENDER_ENGINES_WITH_ENDPOINT_EXCLUSIVE_FRAME_RANGES,
  ShotRenderEngine
} from "../constants";

export const countShotFrameRangeFrames = ({
  frameRange,
  shotEngine
}: {
  frameRange: [number, number];
  shotEngine: ShotRenderEngine;
}): number => {
  const [firstFrame, lastFrame] = frameRange;
  return SHOT_RENDER_ENGINES_WITH_ENDPOINT_EXCLUSIVE_FRAME_RANGES.has(
    shotEngine
  )
    ? lastFrame - firstFrame
    : lastFrame - firstFrame + 1;
};
