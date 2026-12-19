import { z } from "zod";

export const REFERENCE_AUDIO_CLIP_STATUSES = [
  "pending_upload",
  "processing",
  "ready",
  "failed"
] as const;

export const ReferenceAudioClipStatusSchema = z.enum(
  REFERENCE_AUDIO_CLIP_STATUSES
);

export type ReferenceAudioClipStatus = z.infer<
  typeof ReferenceAudioClipStatusSchema
>;

export const ReferenceAudioClipAssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().nullable(),
  type: z.literal("AUDIO"),
  data: z.object({
    status: ReferenceAudioClipStatusSchema,
    error: z.string().nullish(),
    duration_s: z.number().nullish()
  })
});

export type ReferenceAudioClipAsset = z.infer<
  typeof ReferenceAudioClipAssetSchema
>;
