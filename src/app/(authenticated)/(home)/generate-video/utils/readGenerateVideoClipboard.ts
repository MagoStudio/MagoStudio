import { isFirstLastFrameVideoEngine } from "@domains/renders/utils/isFirstLastFrameVideoEngine";
import { z } from "zod";

import {
  GENERATE_VIDEO_MAX_REFERENCE_AUDIO_CLIP_COUNT,
  GENERATE_VIDEO_MODELS
} from "../constants";

import { findGenerateVideoMaxReferenceImageCountForModel } from "./findGenerateVideoMaxReferenceImageCountForModel";
import { generateVideoFormSchema } from "./generateVideoFormSchema";
import { resolveGenerateVideoDurationSecondsForModel } from "./resolveGenerateVideoDurationSecondsForModel";
import { resolveGenerateVideoResolutionForModel } from "./resolveGenerateVideoResolutionForModel";
import { restoreReferenceTagsInGenerateVideoPrompt } from "./restoreReferenceTagsInGenerateVideoPrompt";
import { selectGenerateVideoSourcesForModel } from "./selectGenerateVideoSourcesForModel";

const GENERATE_VIDEO_MAX_REFERENCE_IMAGE_COUNT = Math.max(
  ...GENERATE_VIDEO_MODELS.map(findGenerateVideoMaxReferenceImageCountForModel)
);

const source = z.object({
  asset_id: z.string().min(1),
  type: z.enum([
    "reference_frame",
    "first_frame",
    "last_frame",
    "reference_audio"
  ])
});
const clipboardSchema = z.object({
  mago_engine: generateVideoFormSchema.shape.model,
  prompt: z.string(),
  resolution: generateVideoFormSchema.shape.resolution,
  durationInSeconds: generateVideoFormSchema.shape.durationSeconds,
  aspect_ratio: generateVideoFormSchema.shape.aspectRatio.optional(),
  safe_mode: z.boolean().nullish(),
  draft: z.boolean().nullish(),
  prime: z.boolean().nullish(),
  sources: z
    .array(source)
    .max(
      GENERATE_VIDEO_MAX_REFERENCE_IMAGE_COUNT +
        GENERATE_VIDEO_MAX_REFERENCE_AUDIO_CLIP_COUNT
    )
    .optional(),
  image_ids: z
    .array(z.string().min(1))
    .max(GENERATE_VIDEO_MAX_REFERENCE_IMAGE_COUNT)
    .nullish()
});

export function readGenerateVideoClipboard(
  input: unknown,
  mayDisableSafety: boolean
) {
  const settings = clipboardSchema.parse(input);
  const pastedSources = selectGenerateVideoSourcesForModel(
    settings.sources ??
      (settings.image_ids ?? []).map((asset_id) => ({
        asset_id,
        type: "reference_frame" as const
      })),
    settings.mago_engine
  );
  return {
    form: {
      model: settings.mago_engine,
      prompt: restoreReferenceTagsInGenerateVideoPrompt({
        model: settings.mago_engine,
        prompt: settings.prompt,
        attachedSources: pastedSources
      }),
      resolution: resolveGenerateVideoResolutionForModel({
        model: settings.mago_engine,
        resolution: settings.resolution
      }),
      durationSeconds: resolveGenerateVideoDurationSecondsForModel({
        model: settings.mago_engine,
        durationSeconds: settings.durationInSeconds
      }),
      ...(settings.aspect_ratio &&
        !isFirstLastFrameVideoEngine(settings.mago_engine) && {
          aspectRatio: settings.aspect_ratio
        }),
      isSafetyOn: !mayDisableSafety || (settings.safe_mode ?? true),
      isDraftModeOn: settings.draft ?? false,
      isHappyWanPrimeSelected: settings.prime ?? false
    },
    sources: pastedSources
  };
}
