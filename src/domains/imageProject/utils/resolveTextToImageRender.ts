import { estimateSheetImageCredits } from "@domains/scriptProject/utils/estimateSheetImageCredits";
import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { NANOBANANA_2_RESOLUTION_COST } from "@home/components/Navbar/Img2ImgModalV2/schemas/nanobanana2.schema";
import { Img2ImgSettings } from "@models/img2img/types";

export type TextToImageRender = {
  renderModel: string;
  modelSettings: Partial<Img2ImgSettings>;
  credits: number;
};

export const resolveTextToImageRender = (
  formValues: Img2ImgType,
  outputSize: [number, number]
): TextToImageRender | undefined => {
  switch (formValues.model) {
    case "seedream_5_pro":
      return {
        renderModel: "seedream_5_pro_t2i",
        modelSettings: {},
        credits: estimateSheetImageCredits("seedream_5_pro_t2i", outputSize)
      };
    case "gpt_image_2_5_azure":
      return {
        renderModel: "gpt_image_2_5_azure_t2i",
        modelSettings: { num_images: 1 },
        credits: 0
      };
    case "gpt_image_2_6":
      return {
        renderModel: "gpt_image_2_6_t2i",
        modelSettings: {},
        credits: estimateSheetImageCredits("gpt_image_2_6_t2i", outputSize)
      };
    case "nanobanana_2":
      return {
        renderModel: "nanobanana_2_t2i",
        modelSettings: { resolution: formValues.resolution },
        credits: NANOBANANA_2_RESOLUTION_COST[formValues.resolution]
      };
    default:
      return undefined;
  }
};
