import { Img2ImgSchema, Img2ImgType } from "../schemas";

export const buildImg2ImgFormValuesForModel = (
  currentValues: Img2ImgType,
  model: Img2ImgType["model"]
): Img2ImgType => {
  const {
    frameType,
    uploadedImageId,
    iteratedAssetId,
    referenceImages,
    prompt
  } = currentValues;
  const newModelDefaults = Img2ImgSchema.parse({ model });

  return {
    ...newModelDefaults,
    frameType,
    uploadedImageId,
    iteratedAssetId,
    referenceImages,
    ...(prompt ? { prompt } : {})
  };
};
