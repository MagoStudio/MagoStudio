import { RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES } from "@models/video/buildRunmuxSeedance2_5TextToVideoModel";
import { z } from "zod";

import { generateVideoFormSchema } from "./generateVideoFormSchema";
import { resolveGenerateVideoDurationSecondsForModel } from "./resolveGenerateVideoDurationSecondsForModel";
import { resolveGenerateVideoResolutionForModel } from "./resolveGenerateVideoResolutionForModel";
import { restoreImageTagsInMinimaxPrompt } from "./restoreImageTagsInMinimaxPrompt";

const source = z.object({
  asset_id: z.string().min(1),
  type: z.literal("reference_frame")
});
const clipboardSchema = z.object({
  mago_engine: generateVideoFormSchema.shape.model,
  prompt: z.string(),
  resolution: generateVideoFormSchema.shape.resolution,
  durationInSeconds: generateVideoFormSchema.shape.durationSeconds,
  aspect_ratio: generateVideoFormSchema.shape.aspectRatio,
  safe_mode: z.boolean().nullish(),
  sources: z
    .array(source)
    .max(RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES)
    .optional(),
  image_ids: z
    .array(z.string().min(1))
    .max(RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES)
    .nullish()
});

export function readGenerateVideoClipboard(
  input: unknown,
  mayDisableSafety: boolean
) {
  const settings = clipboardSchema.parse(input);
  return {
    form: {
      model: settings.mago_engine,
      prompt: restoreImageTagsInMinimaxPrompt({
        model: settings.mago_engine,
        prompt: settings.prompt
      }),
      resolution: resolveGenerateVideoResolutionForModel({
        model: settings.mago_engine,
        resolution: settings.resolution
      }),
      durationSeconds: resolveGenerateVideoDurationSecondsForModel({
        model: settings.mago_engine,
        durationSeconds: settings.durationInSeconds
      }),
      aspectRatio: settings.aspect_ratio,
      isSafetyOn: !mayDisableSafety || (settings.safe_mode ?? true)
    },
    sources:
      settings.sources ??
      (settings.image_ids ?? []).map((asset_id) => ({
        asset_id,
        type: "reference_frame" as const
      }))
  };
}
