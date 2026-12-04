export const SHEET_RENDER_MODELS = [
  "gpt_image_2_6_t2i",
  "seedream_5_pro_t2i",
  "nanobanana_2_t2i"
] as const;

export type SheetRenderModel = (typeof SHEET_RENDER_MODELS)[number];

export const isSheetRenderModel = (value: unknown): value is SheetRenderModel =>
  SHEET_RENDER_MODELS.some((model) => model === value);
