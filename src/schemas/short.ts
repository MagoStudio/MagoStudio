import { z } from "zod";

import { LOCAL_STORY_FEEDBACK_CODES } from "../../desktop/shared/localStoryFeedback";

const LocalStoryFeedbackSchema = z.object({
  code: z.enum(LOCAL_STORY_FEEDBACK_CODES),
  scene: z.number().optional(),
  token: z.string().optional(),
  styleImageCount: z.number().optional(),
  styleImagesPerPicture: z.number().optional(),
  picks: z.string().optional(),
  unusedImages: z.string().optional()
});

export const SHORT_PIPELINE_STAGES = [
  "script",
  "cast",
  "images",
  "scenes",
  "export"
] as const;

export const SHORT_PIPELINE_STAGES_WITH_UPSCALE = [
  ...SHORT_PIPELINE_STAGES,
  "upscale"
] as const;

const ShortPipelineStageSchema = z.enum([
  "story",
  ...SHORT_PIPELINE_STAGES_WITH_UPSCALE
]);
export type ShortPipelineStage = z.infer<typeof ShortPipelineStageSchema>;

const ShortPipelineStatusSchema = z.enum([
  "idle",
  "running",
  "done",
  "failed",
  "paused",
  "awaiting_approval",
  "awaiting_go_ahead"
]);
export type ShortPipelineStatus = z.infer<typeof ShortPipelineStatusSchema>;

const ShortPipelineSchema = z.object({
  plan_id: z.string().nullable(),
  stage: ShortPipelineStageSchema.nullable(),
  status: ShortPipelineStatusSchema,
  error: z.string().nullable(),
  local_feedback: LocalStoryFeedbackSchema.optional()
});
export type ShortPipeline = z.infer<typeof ShortPipelineSchema>;

const ShortRenderStatusSchema = z.enum([
  "waiting",
  "rendering",
  "ready",
  "failed"
]);
export type ShortRenderStatus = z.infer<typeof ShortRenderStatusSchema>;

const ShortCastMemberSchema = z.object({
  token: z.string(),
  name: z.string(),
  kind: z.enum(["character", "environment", "prop", "crowd"]),
  prompt: z.string().nullable(),
  url: z.string().nullable(),
  asset_id: z.string().nullish(),
  kept_as_uploaded: z.boolean().optional(),
  status: ShortRenderStatusSchema
});
export type ShortCastMember = z.infer<typeof ShortCastMemberSchema>;

const ShortSceneSchema = z.object({
  number: z.number().int(),
  timeline_id: z.string(),
  asset_id: z.string().nullish(),
  sequence_id: z.number().int(),
  heading: z.string().nullable(),
  url: z.string().nullable(),
  poster_url: z.string().nullable(),
  status: ShortRenderStatusSchema,
  error: z.string().nullable(),
  duration_s: z.number().nullable()
});
export type ShortScene = z.infer<typeof ShortSceneSchema>;

const ShortFinalVideoSubtitlesSchema = z.object({
  enabled: z.boolean(),
  status: z.enum(["NONE", "PENDING", "COMPLETED", "FAILED"]),
  available: z.boolean()
});
const ShortFinalVideoSoundtrackSchema = z.object({
  track_asset_id: z.string().nullable(),
  status: z.enum(["NONE", "PENDING", "COMPLETED", "FAILED"]),
  available: z.boolean(),
  url: z.string().nullable().optional()
});
export type ShortFinalVideoSoundtrack = z.infer<
  typeof ShortFinalVideoSoundtrackSchema
>;

const ShortFinalVideoSchema = z.object({
  asset_id: z.string(),
  url: z.string().nullable(),
  stale: z.boolean(),
  captions: ShortFinalVideoSubtitlesSchema.optional().catch(undefined),
  soundtrack: ShortFinalVideoSoundtrackSchema.optional().catch(undefined)
});

const ShortApprovalSchema = z.object({
  scenes: z.array(z.number().int()),
  seconds: z.number(),
  estimated_usd: z.number(),
  estimated_credits: z.number().int().optional(),
  engine: z.string().optional(),
  reason: z.string().nullable()
});
export type ShortApproval = z.infer<typeof ShortApprovalSchema>;

const ShortVideoUpscaleSchema = z.object({
  status: z.enum(["available", "running", "done"]),
  final_resolution: z.enum(["720p", "1080p"]),
  estimated_credits: z.number().int()
});
export type ShortVideoUpscale = z.infer<typeof ShortVideoUpscaleSchema>;

const ShortArcSchema = z.object({
  hook: z.string(),
  inciting_incident: z.string(),
  rising_action: z.string(),
  climax: z.string()
});
export type ShortArc = z.infer<typeof ShortArcSchema>;

const ShortStoryArcEntrySchema = z.object({
  arc: ShortArcSchema,
  message_id: z.string().nullable(),
  created_at: z.string().nullable()
});
export type ShortStoryArcEntry = z.infer<typeof ShortStoryArcEntrySchema>;

export const SHORT_MODES = ["manual", "auto"] as const;
const ShortModeSchema = z.enum(SHORT_MODES);
export type ShortMode = z.infer<typeof ShortModeSchema>;

const ShortStorySchema = z.object({
  title: z.string(),
  logline: z.string(),
  characters: z.array(z.string()),
  places: z.array(z.string()),
  genre: z.string(),
  length_s: z.number().int(),
  beats: z.array(z.string())
});
export type ShortStory = z.infer<typeof ShortStorySchema>;

const ShortStoryEntrySchema = z.object({
  story: ShortStorySchema,
  message_id: z.string().nullable(),
  created_at: z.string().nullable()
});
export type ShortStoryEntry = z.infer<typeof ShortStoryEntrySchema>;

export const SHORT_IMAGE_JOBS = [
  "use_as_is",
  "draw_from",
  "style",
  "idea_only"
] as const;
const ShortImageJobSchema = z.enum(SHORT_IMAGE_JOBS);
export type ShortImageJob = z.infer<typeof ShortImageJobSchema>;

const ShortImageSchema = z.object({
  asset_id: z.string(),
  caption: z.string().nullable(),
  job: ShortImageJobSchema.nullable(),
  subject: z.string(),
  by_user: z.boolean()
});
export type ShortImage = z.infer<typeof ShortImageSchema>;

const ShortGateSchema = z.enum(["story", "script", "assets"]);
export type ShortGate = z.infer<typeof ShortGateSchema>;

const ShortNextStepSchema = z.object({
  gate: ShortGateSchema,
  label: z.string(),
  action: z.enum(["continue", "approve"]),
  estimated_credits: z.number().int().nullable(),
  picture_count: z.number().int().optional(),
  character: z.string().optional(),
  examples: z.array(z.string())
});
export type ShortNextStep = z.infer<typeof ShortNextStepSchema>;

const ShortChatCardSchema = z.object({
  type: z.enum(["asset", "scene", "story", "script"]),
  change: z.string(),
  token: z.string().optional(),
  name: z.string().nullish(),
  timeline_id: z.string().optional(),
  before_asset_id: z.string().nullish(),
  source_asset_id: z.string().nullish(),
  kept_as_uploaded: z.boolean().optional(),
  queued: z.boolean().optional()
});
export type ShortChatCard = z.infer<typeof ShortChatCardSchema>;

const ShortVideoLookSchema = z.object({
  captions: z.boolean(),
  track_asset_id: z.string().nullable()
});

const ShortExportSchema = z.object({
  id: z.string().optional(),
  asset_id: z.string(),
  plan_id: z.string().nullable(),
  variant: z.string().nullable(),
  look: ShortVideoLookSchema.optional().catch(undefined),
  change: z.string().nullable().optional(),
  status: z
    .enum(["ready", "pending", "failed", "superseded"])
    .optional()
    .catch("ready"),
  current: z.boolean().optional(),
  url: z.string().nullable(),
  thumbnail_url: z.string().nullable(),
  message_id: z.string().nullable(),
  created_at: z.string().nullable()
});
export type ShortExport = z.infer<typeof ShortExportSchema>;

const ShortChatAttachmentSchema = z.object({
  asset_id: z.string(),
  url: z.string().nullable(),
  thumbnail_url: z.string().nullable()
});

export const ShortRenderAspectSchema = z.enum([
  "4:3",
  "3:4",
  "9:16",
  "16:9",
  "1:1"
]);
export type ShortRenderAspect = z.infer<typeof ShortRenderAspectSchema>;

export const ShortRenderResolutionSchema = z.enum(["480p", "720p"]);
export type ShortRenderResolution = z.infer<typeof ShortRenderResolutionSchema>;

export const ShortCropAspectSchema = z.enum(["9:16"]).nullable();
export type ShortCropAspect = z.infer<typeof ShortCropAspectSchema>;

export const ShortFinalResolutionSchema = z.enum(["720p", "1080p"]).nullable();
export type ShortFinalResolution = z.infer<typeof ShortFinalResolutionSchema>;

const ShortRenderSettingsSchema = z.object({
  render_aspect: ShortRenderAspectSchema,
  render_resolution: ShortRenderResolutionSchema,
  crop_aspect: ShortCropAspectSchema,
  final_resolution: ShortFinalResolutionSchema
});
export type ShortRenderSettings = z.infer<typeof ShortRenderSettingsSchema>;

const ShortReportedRenderSettingsSchema = z.object({
  render_aspect: ShortRenderAspectSchema.optional().catch(undefined),
  render_resolution: ShortRenderResolutionSchema.optional().catch(undefined),
  crop_aspect: ShortCropAspectSchema.optional().catch(undefined),
  final_resolution: ShortFinalResolutionSchema.optional().catch(undefined)
});
export type ShortReportedRenderSettings = z.infer<
  typeof ShortReportedRenderSettingsSchema
>;

export const SHORT_PROMPT_KEYS = ["chat", "story", "casting"] as const;
export type ShortPromptKey = (typeof SHORT_PROMPT_KEYS)[number];

export const ShortPromptDefaultsSchema = z.object({
  chat: z.string(),
  story: z.string(),
  casting: z.string()
});
export type ShortPromptDefaults = z.infer<typeof ShortPromptDefaultsSchema>;

const ShortPromptOverridesSchema = ShortPromptDefaultsSchema.partial();
export type ShortPromptOverrides = z.infer<typeof ShortPromptOverridesSchema>;

export const ShortSchema = z.object({
  project_id: z.string(),
  name: z.string(),
  prompt: z.string(),
  source: z.string(),
  script: z.string().nullable(),
  target_duration_s: z.number().int().nullable(),
  engine_id: z.string().nullable().optional(),
  local_image_model: z.string().optional(),
  before_video_approval: z.boolean().optional(),
  queued_edits: z.number().int().nonnegative().optional(),
  remembered_edits: z.number().int().nonnegative().optional(),
  arc: ShortArcSchema.nullable().optional(),
  arcs: z.array(ShortStoryArcEntrySchema).optional(),
  warnings: z.array(z.string()),
  pipeline: ShortPipelineSchema,
  cast: z.array(ShortCastMemberSchema),
  scenes: z.array(ShortSceneSchema),
  approval: ShortApprovalSchema.nullable(),
  final: ShortFinalVideoSchema.nullable(),
  upscale: ShortVideoUpscaleSchema.nullable()
    .optional()
    .catch(({ error }) => {
      console.error("The short's upscale offer could not be read:", error);
      return null;
    }),
  exports: z.array(ShortExportSchema).optional(),
  mode: ShortModeSchema.optional().catch("auto"),
  story: ShortStorySchema.nullable().optional().catch(null),
  stories: z.array(ShortStoryEntrySchema).optional().catch([]),
  images: z.array(ShortImageSchema).optional().catch([]),
  gate: ShortGateSchema.nullable().optional().catch(null),
  next_step: ShortNextStepSchema.nullable().optional().catch(null),
  reference_images: z.array(ShortChatAttachmentSchema).optional().default([]),
  render_settings:
    ShortReportedRenderSettingsSchema.optional().catch(undefined),
  prompt_overrides: ShortPromptOverridesSchema.optional().catch(undefined)
});
export type Short = z.infer<typeof ShortSchema>;

const ShortListItemSchema = z.object({
  local: z.boolean().optional(),
  project_id: z.string(),
  name: z.string(),
  updated_at: z.string().nullable()
});
export type ShortListItem = z.infer<typeof ShortListItemSchema>;

export const ShortListSchema = z.array(ShortListItemSchema);

export const CreatedShortSchema = z.object({
  project_id: z.string(),
  plan_id: z.string()
});
export type CreatedShort = z.infer<typeof CreatedShortSchema>;

const ShortChatMessageStatusSchema = z.enum(["PENDING", "COMPLETED", "FAILED"]);
export type ShortChatMessageStatus = z.infer<
  typeof ShortChatMessageStatusSchema
>;

const ShortChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  status: ShortChatMessageStatusSchema,
  content: z.string().nullable(),
  local_feedback: LocalStoryFeedbackSchema.optional(),
  attachments: z.array(ShortChatAttachmentSchema).optional().default([]),
  question: z.string().nullish(),
  options: z.array(z.string()).nullish(),
  custom_answer_label: z.string().nullish(),
  cards: z.array(ShortChatCardSchema).optional().catch([]),
  created_at: z.string().nullable()
});
export type ShortChatMessage = z.infer<typeof ShortChatMessageSchema>;

export const ShortChatMessagesSchema = z.array(ShortChatMessageSchema);

export const PostedShortChatMessageSchema = z.object({
  id: z.string(),
  status: z.string()
});
export type PostedShortChatMessage = z.infer<
  typeof PostedShortChatMessageSchema
>;
