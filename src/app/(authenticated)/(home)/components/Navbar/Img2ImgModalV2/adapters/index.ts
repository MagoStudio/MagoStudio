import { Img2ImgType } from "../schemas";

import { gptImage26Adapter } from "./gptImage26.adapter";
import { nanobanana2Adapter } from "./nanobanana2.adapter";
import { nanobananaProAdapter } from "./nanobananaPro.adapter";
import { qwenAdapter } from "./qwen.adapter";
import { seedream5ProAdapter } from "./seedream5Pro.adapter";
import { ModelAdapter } from "./types";

export const modelAdapters = {
  seedream_5_pro: seedream5ProAdapter,
  nanobanana_2: nanobanana2Adapter,
  nanobanana_pro: nanobananaProAdapter,
  qwen: qwenAdapter,
  gpt_image_2_5_azure: {
    buildSettings: () => ({ num_images: 1 }),
    computeCost: () => 0,
    availableInRelaxedMode: false
  },
  gpt_image_2_6: gptImage26Adapter
} satisfies {
  [M in Img2ImgType["model"]]: ModelAdapter<Extract<Img2ImgType, { model: M }>>;
};

export const getAdapter = <D extends Img2ImgType>(data: D): ModelAdapter<D> =>
  modelAdapters[data.model] as ModelAdapter<D>;
