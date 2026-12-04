import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";

export const collectImageProjectInputImageIds = (
  formValues: Img2ImgType
): string[] =>
  [formValues.uploadedImageId, ...(formValues.referenceImages ?? [])].filter(
    (assetId): assetId is string => Boolean(assetId)
  );
