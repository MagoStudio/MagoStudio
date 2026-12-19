import { getTrackAssetData } from "@domains/track/utils/getTrackAssetData";
import { Layer } from "@schemas/layer";

const isPositiveFps = (fps: number | undefined): fps is number =>
  fps !== undefined && Number.isFinite(fps) && fps > 0;

export const getInputVideoFps = (
  sourceTrack: Layer | undefined
): number | undefined => {
  const asset = getTrackAssetData(sourceTrack);
  if (isPositiveFps(asset?.fps)) return asset.fps;
  if (isPositiveFps(asset?.output_fps)) return asset.output_fps;
  return undefined;
};
