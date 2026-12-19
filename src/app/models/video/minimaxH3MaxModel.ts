import { estimateShotRenderCredits } from "@domains/scriptProject/utils/estimateShotRenderCredits";
import { SHOT_FPS } from "@domains/scriptProject/utils/snapShotFrames";
import { IMAGE_UPLOAD_LIMITS } from "@utils/image/imageUploadLimits";

import { RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES } from "./buildRunmuxSeedance2_5TextToVideoModel";
import { passThroughOwnedSources } from "./passThroughOwnedSources";
import { VideoEngine, VideoModelDefinition } from "./types";

export function estimateMinimaxH3MaxCredits(
  resolution: string,
  frames: number,
  referenceImageSizes: ([number, number] | null)[] = [],
  referenceAudioSeconds = 0
) {
  const edge = parseInt(resolution, 10);
  return estimateShotRenderCredits({
    shotEngine: VideoEngine.minimax_h3_max,
    outputSize: [edge, edge],
    shotFrames: frames,
    referenceImageSizes,
    referenceAudioSeconds
  });
}

export const minimaxH3MaxModel: VideoModelDefinition = {
  name: VideoEngine.minimax_h3_max,
  displayName: "MiniMax H3 Max",
  description: "Generate a video from a prompt and reference images",
  type: "render",
  status: "hidden",
  settingsGroups: [
    {
      name: "Basic",
      level: "main",
      sections: [
        {
          name: undefined,
          settings: [
            {
              key: "image_ids",
              type: "array",
              label: "Reference (up to 9 images)",
              tooltip: "Images the prompt refers to as @Image1, @Image2…",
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
            }
          ]
        }
      ]
    }
  ],
  capabilities: { supportsReferenceAudioSources: true },
  renderDurationLimits: {
    defaultFrameRange: { defaultRenderSeconds: 5, testRenderSeconds: 5 },
    modelLimits: { minSeconds: 5, maxSeconds: 15 }
  },
  calcEstimatedRenderTime: (settings, frames) => ({
    impactToShow: estimateMinimaxH3MaxCredits(
      typeof settings.resolution === "string" ? settings.resolution : "768P",
      typeof settings.durationInSeconds === "number"
        ? settings.durationInSeconds * SHOT_FPS
        : frames
    )
  }),
  formatValuesForBackend: (settings) => ({
    mago_engine: VideoEngine.minimax_h3_max,
    prompt: (typeof settings.prompt === "string" ? settings.prompt : "")
      .replace(/@image(\d+)\b/gi, "Image $1")
      .replace(/@audio(\d+)\b/gi, "Audio $1"),
    resolution: (typeof settings.resolution === "string"
      ? settings.resolution
      : "768P"
    ).toUpperCase(),
    aspect_ratio: settings.aspect_ratio,
    durationInSeconds: settings.durationInSeconds,
    fps: settings.fps,
    frameRangeSeconds: [0, Number(settings.durationInSeconds)]
  }),
  formatSourcesForBackend: passThroughOwnedSources
};
