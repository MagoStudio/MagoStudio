import { Img2ImgType } from "../schemas";
import { GPT_IMAGE_2_6_CREDITS_PER_IMAGE } from "../schemas/gptImage26.schema";

import { ModelAdapter } from "./types";

type GptImage26Data = Extract<Img2ImgType, { model: "gpt_image_2_6" }>;

export const gptImage26Adapter: ModelAdapter<GptImage26Data> = {
  buildSettings: () => ({ num_images: 1 }),
  computeCost: () => GPT_IMAGE_2_6_CREDITS_PER_IMAGE,
  availableInRelaxedMode: true
};
