/** GPT Image 2 was replaced by GPT Image 2.6 Sunburst without migrating stored data, so projects,
 * clips, plans and saved form state can still name it. Read every stored image model through
 * here so those open on Sunburst; the backend applies the same aliases to requests. */
export const GPT_IMAGE_2_LEGACY_MODEL_ALIASES: Readonly<
  Record<string, string>
> = {
  gpt_image_2: "gpt_image_2_6",
  gpt_image_2_t2i: "gpt_image_2_6_t2i"
};

export function resolveLegacyImageModel(model: string): string;
export function resolveLegacyImageModel<T extends null | undefined>(
  model: string | T
): string | T;
export function resolveLegacyImageModel(model: unknown): unknown;
export function resolveLegacyImageModel(model: unknown): unknown {
  return typeof model === "string"
    ? (GPT_IMAGE_2_LEGACY_MODEL_ALIASES[model] ?? model)
    : model;
}

/** `value` with its `model` field read through `resolveLegacyImageModel`, for stored form state. */
export const withLegacyImageModelResolved = <T>(value: T): T =>
  value !== null && typeof value === "object" && "model" in value
    ? { ...value, model: resolveLegacyImageModel(value.model) }
    : value;
