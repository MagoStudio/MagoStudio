import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  TEXT_TO_VIDEO_PROJECT_ENGINES
} from "@domains/scriptProject/constants";
import {
  HAPPY_WAN_MAX_REFERENCE_AUDIO_CLIP_COUNT,
  HAPPY_WAN_MAX_REFERENCE_AUDIO_TOTAL_SECONDS
} from "@models/video/happyWanLimits";
import { happyWanModel } from "@models/video/happyWanModel";
import { minimaxH3LocalModel } from "@models/video/minimaxH3LocalModel";
import { minimaxH3MaxModel } from "@models/video/minimaxH3MaxModel";
import { runmuxSeedance2_5Fl2vModel } from "@models/video/runmuxSeedance2_5Fl2vModel";
import { runmuxSeedance2_5FlashFl2vModel } from "@models/video/runmuxSeedance2_5FlashFl2vModel";
import { runmuxSeedance2_5FlashModel } from "@models/video/runmuxSeedance2_5FlashModel";
import { runmuxSeedance2_5Model } from "@models/video/runmuxSeedance2_5Model";
import {
  isFrameBasedModelLimits,
  VideoModelDefinition
} from "@models/video/types";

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
  [HAPPY_WAN_SHOT_RENDER_ENGINE]: happyWanModel,
  [RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE]: runmuxSeedance2_5FlashModel,
  [RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE]: runmuxSeedance2_5Model,
  [RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE]: runmuxSeedance2_5Fl2vModel,
  [RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE]:
    runmuxSeedance2_5FlashFl2vModel
};

export const GENERATE_VIDEO_FPS = 24;

export const GENERATE_VIDEO_RESOLUTION_IDS = [
  "480p",
  "720p",
  "768p",
  "1080p"
] as const;

const GENERATE_VIDEO_TIME_BASED_MODEL_LIMITS = Object.values(
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
)
  .map((modelDefinition) => modelDefinition.renderDurationLimits.modelLimits)
  .filter((modelLimits) => !isFrameBasedModelLimits(modelLimits));

export const GENERATE_VIDEO_SHORTEST_MODEL_MINIMUM_SECONDS = Math.min(
  ...GENERATE_VIDEO_TIME_BASED_MODEL_LIMITS.map(
    (modelLimits) => modelLimits.minSeconds
  )
);
export const GENERATE_VIDEO_DEFAULT_SECONDS = 5;
export const GENERATE_VIDEO_MAX_SECONDS = Math.max(
  ...GENERATE_VIDEO_TIME_BASED_MODEL_LIMITS.map(
    (modelLimits) => modelLimits.maxSeconds
  )
);

export const GENERATE_VIDEO_ASPECT_RATIO_IDS = [
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "1:1"
] as const;

export type GenerateVideoReferenceAudioLimits = {
  maxReferenceAudioClipCount: number;
  maxReferenceAudioTotalSeconds: number;
  isLongerReferenceAudioTrimmedToFit: boolean;
};

const SEEDANCE_2_5_REFERENCE_AUDIO_LIMITS: GenerateVideoReferenceAudioLimits = {
  maxReferenceAudioClipCount: 10,
  maxReferenceAudioTotalSeconds: 30,
  isLongerReferenceAudioTrimmedToFit: true
};

export const GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL: Partial<
  Record<GenerateVideoModel, GenerateVideoReferenceAudioLimits>
> = {
  [RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE]: SEEDANCE_2_5_REFERENCE_AUDIO_LIMITS,
  [RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE]:
    SEEDANCE_2_5_REFERENCE_AUDIO_LIMITS,
  [HAPPY_WAN_SHOT_RENDER_ENGINE]: {
    maxReferenceAudioClipCount: HAPPY_WAN_MAX_REFERENCE_AUDIO_CLIP_COUNT,
    maxReferenceAudioTotalSeconds: HAPPY_WAN_MAX_REFERENCE_AUDIO_TOTAL_SECONDS,
    isLongerReferenceAudioTrimmedToFit: false
  },
  [MINIMAX_H3_MAX_SHOT_RENDER_ENGINE]: {
    maxReferenceAudioClipCount: 3,
    maxReferenceAudioTotalSeconds: 15,
    isLongerReferenceAudioTrimmedToFit: false
  }
};

export const GENERATE_VIDEO_MAX_REFERENCE_AUDIO_CLIP_COUNT = Math.max(
  ...Object.values(GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL).map(
    (limits) => limits.maxReferenceAudioClipCount
  )
);
