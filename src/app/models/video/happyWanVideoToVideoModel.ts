import { getDurationFromFrameRange } from "@domains/renders/utils/getDurationFromFrameRange";
import { estimateHappyWanRenderCredits } from "@domains/scriptProject/utils/estimateHappyWanRenderCredits";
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
import { getImageTagSlots } from "./getImageTagSlots";
import {
  HAPPY_WAN_DEFAULT_DURATION_SECONDS,
  HAPPY_WAN_DEFAULT_FPS,
  HAPPY_WAN_MAX_DURATION_SECONDS,
  HAPPY_WAN_MAX_REFERENCE_IMAGES,
  HAPPY_WAN_MIN_DURATION_SECONDS,
  HAPPY_WAN_RESOLUTION_IDS
} from "./happyWanLimits";
import { passThroughOwnedSources } from "./passThroughOwnedSources";
import { referenceFrameAssetIdsFromSources } from "./referenceFrameAssetIdsFromSources";
import { convertPromptTagsToHappyWanReferenceTags } from "./utils/convertPromptTagsToHappyWanReferenceTags";
import { findShortEdgePxOfRunmuxResolution } from "./utils/findShortEdgePxOfRunmuxResolution";
import { restoreReferenceTagsInHappyWanPrompt } from "./utils/restoreReferenceTagsInHappyWanPrompt";

const HAPPY_WAN_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION = "720p";
const HAPPY_WAN_ADAPTIVE_ASPECT_RATIO = "adaptive";

const calcEstimatedRenderTime: CalcEstimatedRenderTimeFunction = (
  renderSettings,
  frameRangeLength
) => {
  const fps =
    typeof renderSettings.fps === "number" && renderSettings.fps > 0
      ? renderSettings.fps
      : HAPPY_WAN_DEFAULT_FPS;
  const billedSeconds = Math.round(frameRangeLength / fps);

  return {
    impactToShow: estimateHappyWanRenderCredits({
      isPrime: renderSettings.prime === true,
      shortEdgePx: findShortEdgePxOfRunmuxResolution(renderSettings.resolution),
      billedSeconds,
      referenceVideoSeconds: billedSeconds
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
    prime,
    image_ids: _imageIds,
    generate_audio: _generateAudio,
    safe_mode: _safeMode,
    ...rest
  } = settings;
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    context.sources
  ).slice(0, HAPPY_WAN_MAX_REFERENCE_IMAGES);
  const duration = getDurationFromFrameRange(context.frameRange, context.fps);

  return {
    ...rest,
    prompt: convertPromptTagsToHappyWanReferenceTags(
      typeof prompt === "string" ? prompt : ""
    ),
    prime: prime === true,
    fps: context.fps,
    durationInSeconds: Math.floor(duration + Number.EPSILON * duration),
    frameRangeSeconds: [
      context.frameRange[0] / context.fps,
      context.frameRange[1] / context.fps
    ],
    resolution:
      typeof resolution === "string"
        ? resolution
        : HAPPY_WAN_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION,
    aspect_ratio:
      typeof aspect_ratio === "string"
        ? aspect_ratio
        : HAPPY_WAN_ADAPTIVE_ASPECT_RATIO,
    generate_audio: true,
    image_ids:
      referenceImageAssetIds.length > 0 ? referenceImageAssetIds : undefined
  };
};

const SHOT_INPUT_VIDEO_COUNT = 1;

const formatValuesForFrontend = (values: VideoSettings): VideoSettings => {
  if (typeof values.prompt !== "string") return values;

  return {
    ...values,
    prompt: restoreReferenceTagsInHappyWanPrompt({
      prompt: values.prompt,
      attachedReferenceImageCount: Array.isArray(values.image_ids)
        ? values.image_ids.length
        : 0,
      attachedReferenceVideoCount: SHOT_INPUT_VIDEO_COUNT,
      attachedReferenceAudioClipCount: 0
    })
  };
};

const tagNewReferenceImagesInPrompt = (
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

const findImageTagWithoutImageError = (
  prompt: string,
  referenceImageAssetIds: string[]
): string | null => {
  const imageNumberWithoutImage = Array.from(getImageTagSlots(prompt))
    .map(Number)
    .sort((first, second) => first - second)
    .find((imageNumber) => !referenceImageAssetIds[imageNumber - 1]);

  return imageNumberWithoutImage === undefined
    ? null
    : `Please add @Image${imageNumberWithoutImage} or remove it from your prompt`;
};

export const happyWanVideoToVideoModel: VideoModelDefinition = {
  name: VideoEngine.happy_wan,
  capabilities: {
    overwritesPromptOnSelect: true
  },
  displayName: "HappyWan - vid2vid",
  description:
    "Transform your video using reference images with up to 50 image inputs",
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
      defaultRenderSeconds: HAPPY_WAN_DEFAULT_DURATION_SECONDS,
      testRenderSeconds: HAPPY_WAN_MIN_DURATION_SECONDS
    },
    modelLimits: {
      wholeSecondsOnly: true,
      minSeconds: HAPPY_WAN_MIN_DURATION_SECONDS,
      maxSeconds: HAPPY_WAN_MAX_DURATION_SECONDS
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
              ui: "Prompt",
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

                const referenceImageAssetIds =
                  referenceFrameAssetIdsFromSources(sources);

                return (
                  findImageTagWithoutImageError(
                    value,
                    referenceImageAssetIds
                  ) ??
                  findUnreferencedImageTagError(
                    value,
                    referenceImageAssetIds,
                    HAPPY_WAN_MAX_REFERENCE_IMAGES
                  )
                );
              }
            },
            {
              key: "image_ids",
              type: "array",
              label: "Reference (up to 50 images)",
              tooltip: "Scenery, style or atmosphere references",
              ui: "MultiImageUploaderWithModifyFrameButton",
              specificConfig: {
                sourceRoles: ["reference_frame"],
                maxFileSizeBytes: IMAGE_UPLOAD_LIMITS.maxFileSizeBytes,
                minDimension: IMAGE_UPLOAD_LIMITS.minDimension,
                maxDimension: IMAGE_UPLOAD_LIMITS.maxDimension,
                errorKeyTooSmall: "upload_button_image_input_too_small",
                errorKeyTooBig: "upload_button_image_input_too_big",
                maxImageSlots: HAPPY_WAN_MAX_REFERENCE_IMAGES
              },
              defaultValue: [],
              nullable: true
            },
            {
              key: "prime",
              type: "boolean",
              label: "Quality",
              tooltip: "",
              ui: "HappyWanQualitySwitcher",
              defaultValue: false,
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
              key: "resolution",
              type: "enum",
              label: "Resolution",
              tooltip: "Output video resolution",
              ui: "SelectInput",
              options: HAPPY_WAN_RESOLUTION_IDS.map((resolutionId) => ({
                value: resolutionId,
                label: resolutionId
              })),
              defaultValue: HAPPY_WAN_VIDEO_TO_VIDEO_DEFAULT_RESOLUTION,
              nullable: false
            },
            {
              key: "aspect_ratio",
              type: "enum",
              label: "Aspect ratio",
              tooltip: "Output video aspect ratio",
              ui: "SelectInput",
              options: [
                { value: HAPPY_WAN_ADAPTIVE_ASPECT_RATIO, label: "Adaptive" },
                { value: "21:9", label: "21:9" },
                { value: "16:9", label: "16:9" },
                { value: "4:3", label: "4:3" },
                { value: "1:1", label: "1:1" },
                { value: "3:4", label: "3:4" },
                { value: "9:16", label: "9:16" }
              ],
              defaultValue: HAPPY_WAN_ADAPTIVE_ASPECT_RATIO,
              nullable: false
            }
          ]
        }
      ]
    }
  ],
  formatValuesForBackend,
  formatValuesForFrontend,
  formatSourcesForBackend: passThroughOwnedSources,
  onValueChange: tagNewReferenceImagesInPrompt
};
