import { z } from "zod";

import {
  CommonModelSchema,
  DEFAULT_IMG2IMG_PROMPT,
  validateUploadMode
} from "./common.schema";

/** Mirrors MagoBackend's flat GPT Image 2.6 Sunburst price: every image, edit or text-to-image,
 * renders at 2 MP with high quality and high reasoning. */
export const GPT_IMAGE_2_6_CREDITS_PER_IMAGE = 190;

export const GptImage26Schema = validateUploadMode(
  z.object({
    ...CommonModelSchema,
    model: z.literal("gpt_image_2_6"),
    prompt: z.string().default(DEFAULT_IMG2IMG_PROMPT),
    referenceImages: z.array(z.string()).max(9).default([]),
    generationCost: z.number().default(GPT_IMAGE_2_6_CREDITS_PER_IMAGE)
  })
);
