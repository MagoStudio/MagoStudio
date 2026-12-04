import { SCRIPT_PROJECT_ASPECT_RATIOS } from "@domains/scriptProject/constants";
import { buildSheetOutputSize } from "@domains/scriptProject/utils/buildSheetOutputSize";

import {
  DEFAULT_IMAGE_PROJECT_ASPECT_RATIO,
  IMAGE_PROJECT_IMAGE_RESOLUTION,
  IMAGE_TO_EDIT_ASPECT_RATIO,
  ImageProjectAspectRatio
} from "../constants";

type ImageProjectOutputSizeInputs = {
  aspectRatio: ImageProjectAspectRatio;
  imageToEditSize: [number, number] | undefined;
};

const buildOutputSizeForAspectRatio = (
  aspectRatioId: Exclude<
    ImageProjectAspectRatio,
    typeof IMAGE_TO_EDIT_ASPECT_RATIO
  >
): [number, number] => {
  const aspectRatio =
    SCRIPT_PROJECT_ASPECT_RATIOS.find((ratio) => ratio.id === aspectRatioId) ??
    SCRIPT_PROJECT_ASPECT_RATIOS[0];
  return buildSheetOutputSize(
    [aspectRatio.widthUnits, aspectRatio.heightUnits],
    IMAGE_PROJECT_IMAGE_RESOLUTION
  );
};

export const buildImageProjectOutputSize = ({
  aspectRatio,
  imageToEditSize
}: ImageProjectOutputSizeInputs): [number, number] => {
  if (aspectRatio !== IMAGE_TO_EDIT_ASPECT_RATIO) {
    return buildOutputSizeForAspectRatio(aspectRatio);
  }
  return (
    imageToEditSize ??
    buildOutputSizeForAspectRatio(DEFAULT_IMAGE_PROJECT_ASPECT_RATIO)
  );
};
