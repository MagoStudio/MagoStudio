import { isFrameBasedModelLimits } from "@models/video/types";

import {
  GENERATE_VIDEO_MAX_SECONDS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const findGenerateVideoMaxSecondsForModel = (
  model: GenerateVideoFormValues["model"]
): number => {
  const modelLimits =
    GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].renderDurationLimits
      .modelLimits;
  return isFrameBasedModelLimits(modelLimits)
    ? GENERATE_VIDEO_MAX_SECONDS
    : Math.min(modelLimits.maxSeconds, GENERATE_VIDEO_MAX_SECONDS);
};
