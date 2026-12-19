import { getDurationFromFrameRange } from "@domains/renders/utils/getDurationFromFrameRange";
import { estimateHappyWanRenderCredits } from "@domains/scriptProject/utils/estimateHappyWanRenderCredits";
import {
  CalcEstimatedRenderTimeFunction,
  PrepareRenderSettingsContext,
  RenderDurationLimits,
  VideoEngine,
  VideoModelDefinition,
  VideoSettings
} from "@models/video/types";

import {
  HAPPY_WAN_DEFAULT_DURATION_SECONDS,
  HAPPY_WAN_DEFAULT_FPS,
  HAPPY_WAN_MAX_DURATION_SECONDS,
  HAPPY_WAN_MAX_REFERENCE_IMAGES,
  HAPPY_WAN_MIN_DURATION_SECONDS,
  HAPPY_WAN_RESOLUTION_IDS
} from "./happyWanLimits";
import { IMAGE_UPLOADER_LIMITS_CONFIG } from "./imageUploaderLimitsConfig";
import { passThroughOwnedSources } from "./passThroughOwnedSources";
import { referenceFrameAssetIdsFromSources } from "./referenceFrameAssetIdsFromSources";
import { convertPromptTagsToHappyWanReferenceTags } from "./utils/convertPromptTagsToHappyWanReferenceTags";
import { findShortEdgePxOfRunmuxResolution } from "./utils/findShortEdgePxOfRunmuxResolution";

const HAPPY_WAN_TEXT_TO_VIDEO_DEFAULT_RESOLUTION = "720p";
const HAPPY_WAN_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO = "adaptive";

const calcEstimatedRenderTime: CalcEstimatedRenderTimeFunction = (
  renderSettings,
  frameRangeLength
) => {
  const fps =
    typeof renderSettings.fps === "number" && renderSettings.fps > 0
      ? renderSettings.fps
      : HAPPY_WAN_DEFAULT_FPS;
  const billedSeconds =
    typeof renderSettings.durationInSeconds === "number"
      ? Math.round(renderSettings.durationInSeconds)
      : Math.round(frameRangeLength / fps);

  return {
    impactToShow: estimateHappyWanRenderCredits({
      isPrime: renderSettings.prime === true,
      shortEdgePx: findShortEdgePxOfRunmuxResolution(renderSettings.resolution),
      billedSeconds,
      referenceVideoSeconds: 0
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
    durationInSeconds,
    prime,
    image_ids: _imageIds,
    generate_audio: _generateAudio,
    safe_mode: _safeMode,
    ...rest
  } = settings;
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    context.sources
  ).slice(0, HAPPY_WAN_MAX_REFERENCE_IMAGES);

  return {
    ...rest,
    prompt: convertPromptTagsToHappyWanReferenceTags(
      typeof prompt === "string" ? prompt : ""
    ),
    prime: prime === true,
    resolution:
      typeof resolution === "string"
        ? resolution
        : HAPPY_WAN_TEXT_TO_VIDEO_DEFAULT_RESOLUTION,
    aspect_ratio:
      typeof aspect_ratio === "string"
        ? aspect_ratio
        : HAPPY_WAN_TEXT_TO_VIDEO_DEFAULT_ASPECT_RATIO,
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

export const happyWanModel: VideoModelDefinition = {
  name: VideoEngine.happy_wan,
  capabilities: { supportsReferenceAudioSources: true },
  displayName: "HappyWan",
  description: "Generate a video clip from a text prompt",
  type: "render",
  status: "hidden",
  modeAvailability: {
    isRelaxedModeAvailable: false
  },
  calcEstimatedRenderTime,
  renderDurationLimits: {
    defaultFrameRange: {
      defaultRenderSeconds: HAPPY_WAN_DEFAULT_DURATION_SECONDS,
      testRenderSeconds: HAPPY_WAN_MIN_DURATION_SECONDS
    },
    modelLimits: {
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
              tooltip: "Describe the shot: subject, action, camera, light",
              ui: "Prompt",
              defaultValue: "",
              nullable: false,
              errorMessage: "You need to add a prompt",
              specificConfig: { hideAutoPrompt: true, doubleHeight: true }
            },
            {
              key: "image_ids",
              type: "array",
              label: "Reference (up to 50 images)",
              tooltip: "Scenery, style or atmosphere references",
              ui: "MultiImageUploader",
              specificConfig: {
                sourceRoles: ["reference_frame"],
                ...IMAGE_UPLOADER_LIMITS_CONFIG,
                maxImageSlots: HAPPY_WAN_MAX_REFERENCE_IMAGES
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
              options: HAPPY_WAN_RESOLUTION_IDS.map((resolutionId) => ({
                value: resolutionId,
                label: resolutionId
              })),
              defaultValue: HAPPY_WAN_TEXT_TO_VIDEO_DEFAULT_RESOLUTION,
              nullable: false
            },
            {
              key: "durationInSeconds",
              type: "number",
              label: "Duration (seconds)",
              tooltip: "Length of the generated clip",
              ui: "NumberInput",
              min: HAPPY_WAN_MIN_DURATION_SECONDS,
              max: HAPPY_WAN_MAX_DURATION_SECONDS,
              step: 1,
              defaultValue: HAPPY_WAN_DEFAULT_DURATION_SECONDS,
              nullable: false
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
    }
  ],
  formatValuesForBackend,
  formatSourcesForBackend: passThroughOwnedSources
};
