import { z } from "zod";

export const StockVoiceSchema = z.object({
  voice_id: z.string(),
  name: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  description: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  preview_url: z.string().nullable().optional()
});

export type StockVoice = z.infer<typeof StockVoiceSchema>;

export const VOICE_DESIGN_VERSION_STATUSES = [
  "pending",
  "ready",
  "failed"
] as const;

export const VoiceDesignPreviewSchema = z.object({
  generated_voice_id: z.string(),
  url: z.string().nullable().optional(),
  duration_s: z.number().nullable().optional(),
  language: z.string().nullable().optional(),
  kept: z.boolean().default(false),
  pinned: z.boolean().default(false)
});

export type VoiceDesignPreview = z.infer<typeof VoiceDesignPreviewSchema>;

export const VoiceDesignVersionSchema = z.object({
  asset_id: z.string(),
  number: z.number(),
  description: z.string(),
  text: z.string().nullable().optional(),
  enhance: z.boolean().default(false),
  status: z.enum(VOICE_DESIGN_VERSION_STATUSES),
  error: z.string().nullable().optional(),
  preview_text: z.string().nullable().optional(),
  previews: z.array(VoiceDesignPreviewSchema).default([])
});

export type VoiceDesignVersion = z.infer<typeof VoiceDesignVersionSchema>;

const VOICE_SAMPLE_STATUSES = ["pending_upload", "ready", "failed"] as const;

export const VoiceSampleSchema = z.object({
  asset_id: z.string(),
  name: z.string(),
  status: z.enum(VOICE_SAMPLE_STATUSES).nullable().optional(),
  error: z.string().nullable().optional(),
  speech_s: z.number().nullable().optional(),
  speakers: z
    .array(z.object({ speaker_id: z.string().nullable().optional() }))
    .default([]),
  url: z.string().nullable().optional()
});

export type VoiceSample = z.infer<typeof VoiceSampleSchema>;

export const VoiceCloneReadinessSchema = z.object({
  speech_s: z.number().default(0),
  needed_s: z.number().default(0),
  ready: z.boolean().default(false),
  blocked: z.array(z.string()).default([]),
  crowded_sample_ids: z.array(z.string()).default([]),
  clone_credits: z.number().nullable().optional()
});

export type VoiceCloneReadiness = z.infer<typeof VoiceCloneReadinessSchema>;

export const LibraryVoiceSchema = z.object({
  asset_id: z.string(),
  name: z.string(),
  character_layer_id: z.string().nullable().optional(),
  character_name: z.string().nullable().optional(),
  project_name: z.string().nullable().optional(),
  voice_id: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  preview_url: z.string().nullable().optional(),
  consent: z
    .object({
      affirmed_by: z.string().nullable().optional(),
      affirmed_at: z.string().nullable().optional()
    })
    .nullable()
    .optional(),
  samples: z.array(VoiceSampleSchema).optional(),
  readiness: VoiceCloneReadinessSchema.nullable().optional(),
  design: z
    .object({
      versions: z.array(VoiceDesignVersionSchema).default([]),
      pinned: z
        .object({
          version_asset_id: z.string(),
          generated_voice_id: z.string()
        })
        .nullable()
        .optional()
    })
    .nullable()
    .optional()
});

export type LibraryVoice = z.infer<typeof LibraryVoiceSchema>;

export const VoiceDesignStartedSchema = z.object({
  voice: LibraryVoiceSchema,
  version: VoiceDesignVersionSchema.omit({ previews: true }),
  reused: z.boolean().default(false)
});

export type VoiceDesignStarted = z.infer<typeof VoiceDesignStartedSchema>;
