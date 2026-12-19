export const FREE_STORY_IMAGE_MODEL = "gpt_image_2_5_azure_t2i";

export const WIDE_ENVIRONMENT_RENDER_MODEL = "seedream_5_pro_t2i";
const PANORAMA_WIDTH = 2048;
const PANORAMA_HEIGHT = 1024;
export const WIDE_ENVIRONMENT_OUTPUT_SIZE = [
  PANORAMA_WIDTH,
  PANORAMA_HEIGHT
] as const;

export const SHEET_RENDER_MODELS = [
  "gpt_image_2_6_t2i",
  "gpt_image_2_5_azure_t2i",
  "seedream_5_pro_t2i",
  "nanobanana_2_t2i"
] as const;

export type SheetRenderModel = (typeof SHEET_RENDER_MODELS)[number];

export const isSheetRenderModel = (value: unknown): value is SheetRenderModel =>
  SHEET_RENDER_MODELS.some((model) => model === value);
