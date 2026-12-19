import { getDurationFromFrameRange } from "@domains/renders/utils/getDurationFromFrameRange";
import { ShotRenderEngine } from "@domains/scriptProject/constants";
import { estimateRunmuxSeedance2_5ShotRenderCredits } from "@domains/scriptProject/utils/estimateRunmuxSeedance2_5ShotRenderCredits";
import { Setting } from "@models/shared/types";
import {
  CalcEstimatedRenderTimeFunction,
  PrepareRenderSettingsContext,
  RenderDurationLimits,
  VideoEngine,
  VideoModelDefinition,
  VideoSettings
} from "@models/video/types";

import { IMAGE_UPLOADER_LIMITS_CONFIG } from "./imageUploaderLimitsConfig";
import { passThroughOwnedSources } from "./passThroughOwnedSources";
import { referenceFrameAssetIdsFromSources } from "./referenceFrameAssetIdsFromSources";
import { findShortEdgePxOfRunmuxResolution } from "./utils/findShortEdgePxOfRunmuxResolution";

const RUNMUX_TEXT_TO_VIDEO_DEFAULT_RESOLUTION = "480p";
const RUNMUX_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO = "9:16";
const RUNMUX_TEXT_TO_VIDEO_DEFAULT_FPS = 24;
const RUNMUX_TEXT_TO_VIDEO_DEFAULT_DURATION_SECONDS = 5;
const RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS = 5;
const RUNMUX_FIRST_LAST_FRAME_MIN_DURATION_SECONDS = 4;
const RUNMUX_TEXT_TO_VIDEO_MAX_DURATION_SECONDS = 30;
export const RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES = 9;
export const FIRST_LAST_FRAME_SOURCE_ROLES = [
  "first_frame",
  "last_frame"
] as const;

const buildCalcEstimatedRenderTime =
  (shotEngine: ShotRenderEngine): CalcEstimatedRenderTimeFunction =>
  (renderSettings, frameRangeLength) => {
    const fps =
      typeof renderSettings.fps === "number"
        ? renderSettings.fps
        : RUNMUX_TEXT_TO_VIDEO_DEFAULT_FPS;
    const billedSeconds =
      typeof renderSettings.durationInSeconds === "number"
        ? renderSettings.durationInSeconds
        : Math.round(frameRangeLength / fps);

    return {
      impactToShow: estimateRunmuxSeedance2_5ShotRenderCredits({
        shotEngine,
        shortEdgePx: findShortEdgePxOfRunmuxResolution(
          renderSettings.resolution
        ),
        billedSeconds
      })
    };
  };

const formatBaseValuesForBackend = (
  settings: VideoSettings,
  context: PrepareRenderSettingsContext
): VideoSettings => {
  const {
    resolution,
    aspect_ratio: _aspectRatio,
    durationInSeconds,
    image_ids: _imageIds,
    ...rest
  } = settings;

  return {
    ...rest,
    resolution:
      typeof resolution === "string"
        ? resolution
        : RUNMUX_TEXT_TO_VIDEO_DEFAULT_RESOLUTION,
    generate_audio: true,
    durationInSeconds:
      typeof durationInSeconds === "number"
        ? durationInSeconds
        : getDurationFromFrameRange(context.frameRange, context.fps),
    frameRangeSeconds: [
      context.frameRange[0] / context.fps,
      context.frameRange[1] / context.fps
    ],
    fps: context.fps
  };
};

const formatReferenceValuesForBackend = (
  settings: VideoSettings,
  context: PrepareRenderSettingsContext
): VideoSettings => {
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    context.sources
  ).slice(0, RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES);

  return {
    ...formatBaseValuesForBackend(settings, context),
    aspect_ratio:
      typeof settings.aspect_ratio === "string"
        ? settings.aspect_ratio
        : RUNMUX_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO,
    image_ids:
      referenceImageAssetIds.length > 0 ? referenceImageAssetIds : undefined
  };
};

const PROMPT_SETTING: Setting = {
  key: "prompt",
  type: "string",
  label: "Prompt",
  tooltip: "Describe the shot: subject, action, camera, light",
  ui: "PromptWithEnhancePromptButton",
  defaultValue: "",
  nullable: false,
  errorMessage: "You need to add a prompt"
};

const REFERENCE_IMAGES_SETTING: Setting = {
  key: "image_ids",
  type: "array",
  label: "Reference (up to 9 images)",
  tooltip: "Scenery, style or atmosphere references",
  ui: "MultiImageUploader",
  specificConfig: {
    sourceRoles: ["reference_frame"],
    ...IMAGE_UPLOADER_LIMITS_CONFIG,
    maxImageSlots: RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES
  },
  defaultValue: [],
  nullable: true
};

const FRAME_IMAGE_SETTINGS: Setting[] = [
  {
    key: "first_frame",
    type: "array",
    label: "First frame",
    tooltip: "The image the video starts from",
    ui: "MultiImageUploader",
    specificConfig: {
      sourceRoles: ["first_frame"],
      ...IMAGE_UPLOADER_LIMITS_CONFIG,
      maxImageSlots: 1
    },
    defaultValue: [],
    nullable: false
  },
  {
    key: "last_frame",
    type: "array",
    label: "Last frame (optional)",
    tooltip:
      "The image the video ends on. Leave empty to animate the first frame.",
    ui: "MultiImageUploader",
    specificConfig: {
      sourceRoles: ["last_frame"],
      ...IMAGE_UPLOADER_LIMITS_CONFIG,
      maxImageSlots: 1
    },
    defaultValue: [],
    nullable: true
  }
];

const buildResolutionSetting = (resolutionOptions: string[]): Setting => ({
  key: "resolution",
  type: "enum",
  label: "Resolution",
  tooltip: "Output video resolution",
  ui: "SelectInput",
  options: resolutionOptions.map((resolutionOption) => ({
    value: resolutionOption,
    label: resolutionOption
  })),
  defaultValue: RUNMUX_TEXT_TO_VIDEO_DEFAULT_RESOLUTION,
  nullable: false
});

const buildDurationSetting = (minDurationSeconds: number): Setting => ({
  key: "durationInSeconds",
  type: "number",
  label: "Duration (seconds)",
  tooltip: "Length of the generated clip",
  ui: "NumberInput",
  min: minDurationSeconds,
  max: RUNMUX_TEXT_TO_VIDEO_MAX_DURATION_SECONDS,
  step: 1,
  defaultValue: RUNMUX_TEXT_TO_VIDEO_DEFAULT_DURATION_SECONDS,
  nullable: false
});

const ASPECT_RATIO_SETTING: Setting = {
  key: "aspect_ratio",
  type: "enum",
  label: "Aspect ratio",
  tooltip: "Output video aspect ratio",
  ui: "SelectInput",
  options: [
    { value: "9:16", label: "9:16" },
    { value: "16:9", label: "16:9" },
    { value: "4:3", label: "4:3" },
    { value: "3:4", label: "3:4" },
    { value: "1:1", label: "1:1" }
  ],
  defaultValue: RUNMUX_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO,
  nullable: false
};

type RunmuxSeedance2_5ModelOptions = {
  name: VideoEngine;
  shotEngine: ShotRenderEngine;
  displayName: string;
  resolutionOptions: string[];
};

const buildRunmuxSeedance2_5Model = ({
  name,
  shotEngine,
  displayName,
  description,
  minDurationSeconds,
  settings,
  formatValuesForBackend,
  capabilities
}: Omit<RunmuxSeedance2_5ModelOptions, "resolutionOptions"> & {
  description: string;
  capabilities: VideoModelDefinition["capabilities"];
  minDurationSeconds: number;
  settings: Setting[];
  formatValuesForBackend: VideoModelDefinition["formatValuesForBackend"];
}): VideoModelDefinition => ({
  name,
  capabilities,
  displayName,
  description,
  type: "render",
  status: "hidden",
  modeAvailability: {
    isRelaxedModeAvailable: false
  },
  calcEstimatedRenderTime: buildCalcEstimatedRenderTime(shotEngine),
  renderDurationLimits: {
    defaultFrameRange: {
      defaultRenderSeconds: RUNMUX_TEXT_TO_VIDEO_DEFAULT_DURATION_SECONDS,
      testRenderSeconds: minDurationSeconds
    },
    modelLimits: {
      minSeconds: minDurationSeconds,
      maxSeconds: RUNMUX_TEXT_TO_VIDEO_MAX_DURATION_SECONDS
    }
  } satisfies RenderDurationLimits,
  settingsGroups: [
    {
      name: "Basic",
      level: "main",
      sections: [{ name: undefined, settings }]
    }
  ],
  formatValuesForBackend,
  formatSourcesForBackend: passThroughOwnedSources
});

export const buildRunmuxSeedance2_5TextToVideoModel = ({
  resolutionOptions,
  ...model
}: RunmuxSeedance2_5ModelOptions): VideoModelDefinition =>
  buildRunmuxSeedance2_5Model({
    ...model,
    description: "Generate a video clip from a text prompt",
    minDurationSeconds: RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS,
    settings: [
      PROMPT_SETTING,
      REFERENCE_IMAGES_SETTING,
      buildResolutionSetting(resolutionOptions),
      buildDurationSetting(RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS),
      ASPECT_RATIO_SETTING
    ],
    formatValuesForBackend: formatReferenceValuesForBackend,
    capabilities: { supportsReferenceAudioSources: true }
  });

export const buildRunmuxSeedance2_5FirstLastFrameModel = ({
  resolutionOptions,
  ...model
}: RunmuxSeedance2_5ModelOptions): VideoModelDefinition =>
  buildRunmuxSeedance2_5Model({
    ...model,
    description: "Animate a video from a first frame to an optional last frame",
    minDurationSeconds: RUNMUX_FIRST_LAST_FRAME_MIN_DURATION_SECONDS,
    settings: [
      PROMPT_SETTING,
      ...FRAME_IMAGE_SETTINGS,
      buildResolutionSetting(resolutionOptions),
      buildDurationSetting(RUNMUX_FIRST_LAST_FRAME_MIN_DURATION_SECONDS)
    ],
    formatValuesForBackend: formatBaseValuesForBackend,
    capabilities: {}
  });
