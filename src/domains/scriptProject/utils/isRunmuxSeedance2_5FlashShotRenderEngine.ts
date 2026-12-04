import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINES,
  ShotRenderEngine
} from "../constants";

export const isRunmuxSeedance2_5FlashShotRenderEngine = (
  shotEngine: ShotRenderEngine | undefined
): boolean =>
  shotEngine !== undefined &&
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINES.has(shotEngine);
