import {
  SEEDANCE_2_5_SHOT_RENDER_ENGINES,
  ShotRenderEngine
} from "../constants";

export const isSeedance2_5ShotRenderEngine = (
  shotEngine: ShotRenderEngine | undefined
): boolean =>
  shotEngine !== undefined && SEEDANCE_2_5_SHOT_RENDER_ENGINES.has(shotEngine);
