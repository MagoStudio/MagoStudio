import { VideoEngine } from "@models/video/types";

const FIRST_LAST_FRAME_ENGINES = new Set<string>([
  VideoEngine.runmux_seedance_2_5_fl2v,
  VideoEngine.runmux_seedance_2_5_flash_fl2v
]);

export const isFirstLastFrameVideoEngine = (
  engine: VideoEngine | string | undefined
): boolean => {
  if (!engine) return false;
  return FIRST_LAST_FRAME_ENGINES.has(engine);
};
