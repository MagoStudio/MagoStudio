import { getDurationFromFrameRange } from "@domains/renders/utils/getDurationFromFrameRange";
import { ShotRenderEngine } from "@domains/scriptProject/constants";
import { estimateRunmuxSeedance2_5ShotRenderCredits } from "@domains/scriptProject/utils/estimateRunmuxSeedance2_5ShotRenderCredits";
import {
  CalcEstimatedRenderTimeFunction,
  PrepareRenderSettingsContext,
  RenderDurationLimits,
  VideoEngine,
  VideoModelDefinition,
  VideoSettings
} from "@models/video/types";
import { IMAGE_UPLOAD_LIMITS } from "@utils/image/imageUploadLimits";

import { passThroughOwnedSources } from "./passThroughOwnedSources";
import { referenceFrameAssetIdsFromSources } from "./referenceFrameAssetIdsFromSources";
import { findShortEdgePxOfRunmuxResolution } from "./utils/findShortEdgePxOfRunmuxResolution";

const RUNMUX_TEXT_TO_VIDEO_DEFAULT_RESOLUTION = "480p";
const RUNMUX_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO = "9:16";
const RUNMUX_TEXT_TO_VIDEO_DEFAULT_FPS = 24;
const RUNMUX_TEXT_TO_VIDEO_DEFAULT_DURATION_SECONDS = 5;
const RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS = 5;
const RUNMUX_TEXT_TO_VIDEO_MAX_DURATION_SECONDS = 30;
export const RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES = 9;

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

const formatValuesForBackend = (
  settings: VideoSettings,
  context: PrepareRenderSettingsContext
): VideoSettings => {
  const {
    resolution,
    aspect_ratio,
    durationInSeconds,
    image_ids: _image_ids,
    ...rest
  } = settings;
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    context.sources
  ).slice(0, RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES);

  return {
    ...rest,
    resolution:
      typeof resolution === "string"
        ? resolution
        : RUNMUX_TEXT_TO_VIDEO_DEFAULT_RESOLUTION,
    aspect_ratio:
      typeof aspect_ratio === "string"
        ? aspect_ratio
        : RUNMUX_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO,
    generate_audio: true,
    durationInSeconds:
      typeof durationInSeconds === "number"
        ? durationInSeconds
        : getDurationFromFrameRange(context.frameRange, context.fps),
    frameRangeSeconds: [
      context.frameRange[0] / context.fps,
      context.frameRange[1] / context.fps
    ],
    fps: context.fps,
    image_ids:
      referenceImageAssetIds.length > 0 ? referenceImageAssetIds : undefined
  };
};

export const buildRunmuxSeedance2_5TextToVideoModel = ({
  name,
  shotEngine,
  displayName,
  resolutionOptions
}: {
  name: VideoEngine;
  shotEngine: ShotRenderEngine;
  displayName: string;
  resolutionOptions: string[];
}): VideoModelDefinition => ({
  name,
  capabilities: {},
  displayName,
  description: "Generate a video clip from a text prompt",
  type: "render",
  status: "hidden",
  modeAvailability: {
    isRelaxedModeAvailable: false
  },
  calcEstimatedRenderTime: buildCalcEstimatedRenderTime(shotEngine),
  renderDurationLimits: {
    defaultFrameRange: {
      defaultRenderSeconds: RUNMUX_TEXT_TO_VIDEO_DEFAULT_DURATION_SECONDS,
      testRenderSeconds: RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS
    },
    modelLimits: {
      minSeconds: RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS,
      maxSeconds: RUNMUX_TEXT_TO_VIDEO_MAX_DURATION_SECONDS
    }
  } satisfies RenderDurationLimits,
  settingsGroups: [
    {
      name: "Basic",
      level: "main",
      sections: [
        {
          name: undefined,
          settings: [
            {
              key: "prompt",
              type: "string",
              label: "Prompt",
              tooltip: "Describe the shot: subject, action, camera, light",
              ui: "PromptWithEnhancePromptButton",
              defaultValue: "",
              nullable: false,
              errorMessage: "You need to add a prompt"
            },
            {
              key: "image_ids",
              type: "array",
              label: "Reference (up to 9 images)",
              tooltip: "Scenery, style or atmosphere references",
              ui: "MultiImageUploader",
              specificConfig: {
                sourceRoles: ["reference_frame"],
                maxFileSizeBytes: IMAGE_UPLOAD_LIMITS.maxFileSizeBytes,
                minDimension: IMAGE_UPLOAD_LIMITS.minDimension,
                maxDimension: IMAGE_UPLOAD_LIMITS.maxDimension,
                errorKeyTooSmall: "upload_button_image_input_too_small",
                errorKeyTooBig: "upload_button_image_input_too_big",
                maxImageSlots: RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES
              },
              defaultValue: [],
              nullable: true
            },
            {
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
            },
            {
              key: "durationInSeconds",
              type: "number",
              label: "Duration (seconds)",
              tooltip: "Length of the generated clip",
              ui: "NumberInput",
              min: RUNMUX_TEXT_TO_VIDEO_MIN_DURATION_SECONDS,
              max: RUNMUX_TEXT_TO_VIDEO_MAX_DURATION_SECONDS,
              step: 1,
              defaultValue: RUNMUX_TEXT_TO_VIDEO_DEFAULT_DURATION_SECONDS,
              nullable: false
            },
            {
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
            }
          ]
        }
      ]
    }
  ],
  formatValuesForBackend,
  formatSourcesForBackend: passThroughOwnedSources
});
