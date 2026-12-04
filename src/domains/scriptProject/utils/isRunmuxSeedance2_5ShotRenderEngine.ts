import {
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINES,
  ShotRenderEngine
} from "../constants";

export const isRunmuxSeedance2_5ShotRenderEngine = (
  shotEngine: ShotRenderEngine | undefined
): boolean =>
  shotEngine !== undefined &&
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINES.has(shotEngine);
