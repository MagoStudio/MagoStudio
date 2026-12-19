import { HAPPY_WAN_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES } from "@models/video/buildRunmuxSeedance2_5TextToVideoModel";
import { HAPPY_WAN_MAX_REFERENCE_IMAGES } from "@models/video/happyWanLimits";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const findGenerateVideoMaxReferenceImageCountForModel = (
  model: GenerateVideoFormValues["model"]
): number =>
  model === HAPPY_WAN_SHOT_RENDER_ENGINE
    ? HAPPY_WAN_MAX_REFERENCE_IMAGES
    : RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES;
