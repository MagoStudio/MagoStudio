import { VideoEngine } from "@models/video/types";

import {
  FAL_SEEDANCE_2_5_REPLACEMENT_SHOT_RENDER_ENGINE,
  NEW_PROJECT_SHOT_RENDER_ENGINE,
  SelectableShotRenderEngine
} from "../constants";

export const findReplacementForRetiredShotRenderEngine = (
  retiredShotEngine: unknown
): SelectableShotRenderEngine =>
  retiredShotEngine === VideoEngine.seedance_2_5
    ? FAL_SEEDANCE_2_5_REPLACEMENT_SHOT_RENDER_ENGINE
    : NEW_PROJECT_SHOT_RENDER_ENGINE;
