import type { Clip } from "@schemas/clip";

import { shotFrameCount } from "../../../../../desktop/shared/shotFrameCount";

export const getClipAtShotFps = ({
  clip,
  shotFps
}: {
  clip: Clip;
  shotFps: number;
}): Clip => {
  const { data } = clip.asset;
  const outputFps = data.output_fps || data.fps;
  const frameCount = data.output_duration || data.total_frames;
  if (!outputFps || outputFps <= 0 || !frameCount || frameCount <= 0) {
    return {
      ...clip,
      asset: { ...clip.asset, data: { ...data, fps: shotFps } }
    };
  }
  const totalFrames = shotFrameCount({ frameCount, outputFps, shotFps });
  const duration = totalFrames - 1;
  return {
    ...clip,
    data: { ...clip.data, duration },
    asset: {
      ...clip.asset,
      data: {
        ...data,
        duration,
        fps: shotFps,
        total_frames: totalFrames,
        output_duration: frameCount,
        output_fps: outputFps
      }
    }
  };
};
