import { getAdapter } from "@home/components/Navbar/Img2ImgModalV2/adapters";
import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";

import { collectImageProjectInputImageIds } from "./collectImageProjectInputImageIds";
import { resolveTextToImageRender } from "./resolveTextToImageRender";

export const estimateImageProjectRenderCredits = (
  formValues: Img2ImgType,
  outputSize: [number, number]
): number | undefined => {
  const hasInputImages =
    collectImageProjectInputImageIds(formValues).length > 0;
  if (hasInputImages) {
    return Math.ceil(getAdapter(formValues).computeCost(formValues));
  }
  return resolveTextToImageRender(formValues, outputSize)?.credits;
};
