import {
  SHOT_RENDER_ENGINES_PLANNED_LIKE_SEEDANCE_2_5,
  ShotRenderEngine
} from "../constants";

export const isShotRenderEnginePlannedLikeSeedance2_5 = (
  shotEngine: ShotRenderEngine | undefined
): boolean =>
  shotEngine !== undefined &&
  SHOT_RENDER_ENGINES_PLANNED_LIKE_SEEDANCE_2_5.has(shotEngine);
