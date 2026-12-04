import { resolveLegacyImageModel } from "@domains/renders/utils/resolveLegacyImageModel";

import { Img2ImgSchema, Img2ImgType } from "../../schemas";

type InputImageOverride = {
  frameImage?: File[];
  frameType?: "upload" | "video";
  uploadedImageId?: string;
};

export const parseSettingsToImg2ImgForm = (
  renderSettings: Record<string, unknown>,
  inputImageOverride: InputImageOverride = {}
): Img2ImgType => {
  return Img2ImgSchema.parse({
    referenceImages: renderSettings.reference_images,
    ...inputImageOverride,
    ...renderSettings,
    model: resolveLegacyImageModel(renderSettings.render_model)
  });
};
