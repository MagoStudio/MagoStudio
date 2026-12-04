import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  TEXT_TO_VIDEO_PROJECT_ENGINES
} from "@domains/scriptProject/constants";
import { minimaxH3LocalModel } from "@models/video/minimaxH3LocalModel";
import { minimaxH3MaxModel } from "@models/video/minimaxH3MaxModel";
import { runmuxSeedance2_5FlashModel } from "@models/video/runmuxSeedance2_5FlashModel";
import { runmuxSeedance2_5Model } from "@models/video/runmuxSeedance2_5Model";
import { VideoModelDefinition } from "@models/video/types";

export const GENERATE_VIDEO_MODELS = [
  ...TEXT_TO_VIDEO_PROJECT_ENGINES,
  "minimax_h3_local"
] as const;

export type GenerateVideoModel = (typeof GENERATE_VIDEO_MODELS)[number];

export const GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL: Record<
  GenerateVideoModel,
  VideoModelDefinition
> = {
  minimax_h3_local: minimaxH3LocalModel,
  [MINIMAX_H3_MAX_SHOT_RENDER_ENGINE]: minimaxH3MaxModel,
  [RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE]: runmuxSeedance2_5FlashModel,
  [RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE]: runmuxSeedance2_5Model
};

export const GENERATE_VIDEO_FPS = 24;

export const GENERATE_VIDEO_RESOLUTION_IDS = [
  "480p",
  "720p",
  "768p",
  "1080p"
] as const;

export const GENERATE_VIDEO_MIN_SECONDS = 5;
export const GENERATE_VIDEO_MAX_SECONDS = 30;

export const GENERATE_VIDEO_ASPECT_RATIO_IDS = [
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "1:1"
] as const;
