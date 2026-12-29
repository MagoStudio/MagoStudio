import { getDurationFromFrameRange } from "@domains/renders/utils/getDurationFromFrameRange";
import { ShotRenderEngine } from "@domains/scriptProject/constants";
import { estimateRunmuxSeedance2_5SourceVideoRenderCredits } from "@domains/scriptProject/utils/estimateRunmuxSeedance2_5SourceVideoRenderCredits";
import {
  CalcEstimatedRenderTimeFunction,
  ModelCategory,
  PrepareRenderSettingsContext,
  RenderDurationLimits,
  VideoEngine,
  VideoModelDefinition,
  VideoSettings
} from "@models/video/types";
import { IMAGE_UPLOAD_LIMITS } from "@utils/image/imageUploadLimits";

import { appendImageTagsToPrompt } from "./appendImageTagsToPrompt";
import { findUnreferencedImageTagError } from "./findUnreferencedImageTagError";
import { passThroughOwnedSources } from "./passThroughOwnedSources";
import { referenceFrameAssetIdsFromSources } from "./referenceFrameAssetIdsFromSources";
import { findNearestNamedAspectRatioOfInputVideo } from "./utils/findNearestNamedAspectRatioOfInputVideo";
import { findShortEdgePxOfRunmuxResolution } from "./utils/findShortEdgePxOfRunmuxResolution";

const RUNMUX_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION = "720p";
const RUNMUX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO = "auto";
const RUNMUX_VIDEO_TO_VIDEO_DEFAULT_FPS = 24;
const RUNMUX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS = 4;
const RUNMUX_VIDEO_TO_VIDEO_MAX_DURATION_SECONDS = 30;
const RUNMUX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES = 9;

const buildCalcEstimatedRenderTime =
  (shotEngine: ShotRenderEngine): CalcEstimatedRenderTimeFunction =>
  (renderSettings, frameRangeLength) => {
    const fps =
      typeof renderSettings.fps === "number" && renderSettings.fps > 0
        ? renderSettings.fps
        : RUNMUX_VIDEO_TO_VIDEO_DEFAULT_FPS;

    return {
      impactToShow: estimateRunmuxSeedance2_5SourceVideoRenderCredits({
        shotEngine,
        shortEdgePx: findShortEdgePxOfRunmuxResolution(
          renderSettings.resolution
        ),
        billedSeconds: Math.round(frameRangeLength / fps)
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
    generate_audio,
    safe_mode,
    image_ids: _image_ids,
    ...rest
  } = settings;
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    context.sources
  ).slice(0, RUNMUX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES);
  const requestedAspectRatio =
    typeof aspect_ratio === "string"
      ? aspect_ratio
      : RUNMUX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO;
  const isAspectRatioFollowingInputVideo =
    requestedAspectRatio === RUNMUX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO;

  const duration = getDurationFromFrameRange(context.frameRange, context.fps);

  return {
    ...rest,
    fps: context.fps,
    durationInSeconds: Math.floor(duration + Number.EPSILON * duration),
    frameRangeSeconds: [
      context.frameRange[0] / context.fps,
      context.frameRange[1] / context.fps
    ],
    resolution:
      typeof resolution === "string"
        ? resolution
        : RUNMUX_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION,
    aspect_ratio: isAspectRatioFollowingInputVideo
      ? (findNearestNamedAspectRatioOfInputVideo(context) ??
        requestedAspectRatio)
      : requestedAspectRatio,
    generate_audio: generate_audio === true,
    safe_mode: safe_mode !== false,
    image_ids:
      referenceImageAssetIds.length > 0 ? referenceImageAssetIds : undefined
  };
};

const onValueChange = (
  key: string,
  value: unknown,
  currentValues: VideoSettings
): Partial<VideoSettings> | undefined => {
  if (key !== "image_ids" || !Array.isArray(value)) return undefined;

  const prompt =
    typeof currentValues.prompt === "string" ? currentValues.prompt : "";
  const promptWithImageTags = appendImageTagsToPrompt(
    value as string[],
    prompt
  );
  return promptWithImageTags ? { prompt: promptWithImageTags } : undefined;
};

export const buildRunmuxSeedance2_5VideoToVideoModel = ({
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
  capabilities: {
    overwritesPromptOnSelect: true
  },
  displayName,
  description:
    "Transform your video using reference images with up to 9 image inputs",
  type: "render",
  status: "active",
  category: ModelCategory.TRANSFORMATION_VFX,
  modeAvailability: {
    isRelaxedModeAvailable: false
  },
  disableDownload: ["frames", "video+frames"],
  calcEstimatedRenderTime: buildCalcEstimatedRenderTime(shotEngine),
  renderDurationLimits: {
    defaultFrameRange: {
      defaultRenderSeconds: 5,
      testRenderSeconds: RUNMUX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS
    },
    modelLimits: {
      wholeSecondsOnly: true,
      minSeconds: RUNMUX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS,
      maxSeconds: RUNMUX_VIDEO_TO_VIDEO_MAX_DURATION_SECONDS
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
              tooltip: "Give instructions using @video1 and @Image references",
              ui: "PromptWithAdaptI2vButton",
              defaultValue:
                "Use @video1 as a reference for camera movement and composition and turn it into",
              nullable: false,
              errorMessage: "You need to add a prompt",
              specificConfig: {
                hideAutoPrompt: true,
                doubleHeight: true
              },
              customValidation: (value, _allValues, sources = []) => {
                if (!value || typeof value !== "string") return null;

                const imageIds = referenceFrameAssetIdsFromSources(sources);
                const promptLower = value.toLowerCase();

                for (
                  let imageIndex = 0;
                  imageIndex < RUNMUX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES;
                  imageIndex++
                ) {
                  const imageNumber = imageIndex + 1;
                  const isImageTagWithoutImage =
                    promptLower.includes(`@image${imageNumber}`) &&
                    !imageIds[imageIndex];
                  if (isImageTagWithoutImage) {
                    return `Please add @Image${imageNumber} or remove it from your prompt`;
                  }
                }

                return findUnreferencedImageTagError(
                  value,
                  imageIds,
                  RUNMUX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES
                );
              }
            },
            {
              key: "image_ids",
              type: "array",
              label: "Reference (up to 9 images)",
              tooltip: "Scenery, style or atmosphere references",
              ui: "MultiImageUploaderWithModifyFrameButton",
              specificConfig: {
                sourceRoles: ["reference_frame"],
                maxFileSizeBytes: IMAGE_UPLOAD_LIMITS.maxFileSizeBytes,
                minDimension: IMAGE_UPLOAD_LIMITS.minDimension,
                maxDimension: IMAGE_UPLOAD_LIMITS.maxDimension,
                errorKeyTooSmall: "upload_button_image_input_too_small",
                errorKeyTooBig: "upload_button_image_input_too_big",
                maxImageSlots: RUNMUX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES
              },
              defaultValue: [],
              nullable: true
            },
            {
              key: "safe_mode",
              type: "boolean",
              label: "Safety",
              tooltip: "",
              ui: "RunmuxSafetySwitcher",
              defaultValue: true,
              nullable: false
            }
          ]
        }
      ]
    },
    {
      name: "Advanced",
      level: "advanced",
      sections: [
        {
          name: undefined,
          settings: [
            {
              key: "generate_audio",
              type: "boolean",
              label: "Generate audio",
              tooltip: "Generate audio matching your scene",
              ui: "SwitchInput",
              defaultValue: false,
              nullable: false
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
              defaultValue: RUNMUX_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION,
              nullable: false
            },
            {
              key: "aspect_ratio",
              type: "enum",
              label: "Aspect ratio",
              tooltip: "Output video aspect ratio",
              ui: "SelectInput",
              options: [
                { value: "auto", label: "Auto" },
                { value: "21:9", label: "21:9" },
                { value: "16:9", label: "16:9" },
                { value: "4:3", label: "4:3" },
                { value: "1:1", label: "1:1" },
                { value: "3:4", label: "3:4" },
                { value: "9:16", label: "9:16" }
              ],
              defaultValue: RUNMUX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO,
              nullable: false
            }
          ]
        }
      ]
    }
  ],
  formatValuesForBackend,
  formatSourcesForBackend: passThroughOwnedSources,
  onValueChange
});
