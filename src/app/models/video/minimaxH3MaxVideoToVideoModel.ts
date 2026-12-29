import { getDurationFromFrameRange } from "@domains/renders/utils/getDurationFromFrameRange";
import { estimateShotRenderCredits } from "@domains/scriptProject/utils/estimateShotRenderCredits";
import { SHOT_FPS } from "@domains/scriptProject/utils/snapShotFrames";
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
import { convertPromptTagsToMinimaxReferenceTokens } from "./utils/convertPromptTagsToMinimaxReferenceTokens";
import { findNearestNamedAspectRatioOfInputVideo } from "./utils/findNearestNamedAspectRatioOfInputVideo";
import {
  findShortEdgePxOfMinimaxResolution,
  MINIMAX_RESOLUTIONS
} from "./utils/findShortEdgePxOfMinimaxResolution";

const MINIMAX_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION = "768P";
const MINIMAX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO = "adaptive";
const MINIMAX_VIDEO_TO_VIDEO_DEFAULT_FPS = 24;
const MINIMAX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS = 5;
const MINIMAX_VIDEO_TO_VIDEO_MAX_DURATION_SECONDS = 15;
const MINIMAX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES = 9;

const calcEstimatedRenderTime: CalcEstimatedRenderTimeFunction = (
  renderSettings,
  frameRangeLength,
  _skipCnCount,
  sourceImages
) => {
  const fps =
    typeof renderSettings.fps === "number" && renderSettings.fps > 0
      ? renderSettings.fps
      : MINIMAX_VIDEO_TO_VIDEO_DEFAULT_FPS;
  const shortEdgePx = findShortEdgePxOfMinimaxResolution(
    renderSettings.resolution
  );

  return {
    impactToShow: estimateShotRenderCredits({
      shotEngine: VideoEngine.minimax_h3_max,
      outputSize: [shortEdgePx, shortEdgePx],
      shotFrames: (frameRangeLength * SHOT_FPS) / fps,
      referenceImageSizes: (sourceImages?.referenceImageSizes ?? []).slice(
        0,
        MINIMAX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES
      ),
      sourceVideoFrames: frameRangeLength
    })
  };
};

const formatValuesForBackend = (
  settings: VideoSettings,
  context: PrepareRenderSettingsContext
): VideoSettings => {
  const {
    prompt,
    resolution,
    aspect_ratio,
    image_ids: _image_ids,
    ...rest
  } = settings;
  const requestedAspectRatio =
    typeof aspect_ratio === "string"
      ? aspect_ratio
      : MINIMAX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO;
  const isAspectRatioFollowingInputVideo =
    requestedAspectRatio === MINIMAX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO;

  return {
    ...rest,
    prompt: convertPromptTagsToMinimaxReferenceTokens(
      typeof prompt === "string" ? prompt : ""
    ),
    fps: context.fps,
    durationInSeconds: getDurationFromFrameRange(
      context.frameRange,
      context.fps
    ),
    frameRangeSeconds: [
      context.frameRange[0] / context.fps,
      context.frameRange[1] / context.fps
    ],
    resolution:
      typeof resolution === "string"
        ? resolution
        : MINIMAX_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION,
    aspect_ratio: isAspectRatioFollowingInputVideo
      ? (findNearestNamedAspectRatioOfInputVideo(context) ??
        requestedAspectRatio)
      : requestedAspectRatio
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

export const minimaxH3MaxVideoToVideoModel: VideoModelDefinition = {
  name: VideoEngine.minimax_h3_max,
  capabilities: {
    overwritesPromptOnSelect: true
  },
  displayName: "MiniMax H3 Max - vid2vid",
  description:
    "Transform your video using reference images with up to 9 image inputs",
  type: "render",
  status: "active",
  category: ModelCategory.TRANSFORMATION_VFX,
  modeAvailability: {
    isRelaxedModeAvailable: false
  },
  disableDownload: ["frames", "video+frames"],
  calcEstimatedRenderTime,
  renderDurationLimits: {
    defaultFrameRange: {
      defaultRenderSeconds: MINIMAX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS,
      testRenderSeconds: MINIMAX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS
    },
    modelLimits: {
      minSeconds: MINIMAX_VIDEO_TO_VIDEO_MIN_DURATION_SECONDS,
      maxSeconds: MINIMAX_VIDEO_TO_VIDEO_MAX_DURATION_SECONDS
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
                  imageIndex < MINIMAX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES;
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
                  MINIMAX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES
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
                maxImageSlots: MINIMAX_VIDEO_TO_VIDEO_MAX_REFERENCE_IMAGES
              },
              defaultValue: [],
              nullable: true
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
              key: "resolution",
              type: "enum",
              label: "Resolution",
              tooltip: "Output video resolution",
              ui: "SelectInput",
              options: MINIMAX_RESOLUTIONS.map((resolutionOption) => ({
                value: resolutionOption,
                label: resolutionOption
              })),
              defaultValue: MINIMAX_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION,
              nullable: false
            },
            {
              key: "aspect_ratio",
              type: "enum",
              label: "Aspect ratio",
              tooltip: "Output video aspect ratio",
              ui: "SelectInput",
              options: [
                { value: "adaptive", label: "Auto" },
                { value: "21:9", label: "21:9" },
                { value: "16:9", label: "16:9" },
                { value: "4:3", label: "4:3" },
                { value: "1:1", label: "1:1" },
                { value: "3:4", label: "3:4" },
                { value: "9:16", label: "9:16" }
              ],
              defaultValue: MINIMAX_VIDEO_TO_VIDEO_DEFAULT_ASPECT_RATIO,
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
};
