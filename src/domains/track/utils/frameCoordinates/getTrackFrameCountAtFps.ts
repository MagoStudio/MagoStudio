import { Layer } from "@schemas/layer";

import { getTrackAssetData } from "../getTrackAssetData";

export const getTrackFrameCountAtFps = (
  track: Layer,
  timelineFps: number
): number => {
  const asset = getTrackAssetData(track);
  if (!asset) return 0;
  const nominalFrames = asset.duration === undefined ? 0 : asset.duration + 1;
  const measuredFrames = asset.output_duration;
  const hasMeasurement = measuredFrames !== undefined && measuredFrames > 0;
  const sourceFps =
    hasMeasurement && asset.output_fps && asset.output_fps > 0
      ? asset.output_fps
      : asset.fps;
  if (!sourceFps || sourceFps <= 0) return nominalFrames;
  const frames = hasMeasurement ? measuredFrames : nominalFrames;
  return sourceFps === timelineFps
    ? frames
    : (frames / sourceFps) * timelineFps;
};
