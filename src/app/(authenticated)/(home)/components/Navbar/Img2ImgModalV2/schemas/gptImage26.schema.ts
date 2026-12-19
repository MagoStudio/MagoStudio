import { z } from "zod";

import {
  CommonModelSchema,
  DEFAULT_IMG2IMG_PROMPT,
  validateUploadMode
} from "./common.schema";

/** Mirrors MagoBackend's flat GPT Image 2.6 Sunburst price: every image, edit or text-to-image,
 * renders at 2 MP with high quality and high reasoning. */
export const GPT_IMAGE_2_6_CREDITS_PER_IMAGE = 190;

const createGptImageSchema = <
  M extends "gpt_image_2_6" | "gpt_image_2_5_azure"
>(
  model: M,
  cost: number
) =>
  validateUploadMode(
    z.object({
      ...CommonModelSchema,
      model: z.literal(model),
      prompt: z.string().default(DEFAULT_IMG2IMG_PROMPT),
      referenceImages: z.array(z.string()).max(9).default([]),
      generationCost: z.number().default(cost)
    })
  );

export const GptImage26Schema = createGptImageSchema(
  "gpt_image_2_6",
  GPT_IMAGE_2_6_CREDITS_PER_IMAGE
);
export const GptImage25AzureSchema = createGptImageSchema(
  "gpt_image_2_5_azure",
  0
);
