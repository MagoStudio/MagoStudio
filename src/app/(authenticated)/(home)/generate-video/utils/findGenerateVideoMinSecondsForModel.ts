import { isFrameBasedModelLimits } from "@models/video/types";

import {
  GENERATE_VIDEO_SHORTEST_MODEL_MINIMUM_SECONDS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const findGenerateVideoMinSecondsForModel = (
  model: GenerateVideoFormValues["model"]
): number => {
  const modelLimits =
    GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].renderDurationLimits
      .modelLimits;
  return isFrameBasedModelLimits(modelLimits)
    ? GENERATE_VIDEO_SHORTEST_MODEL_MINIMUM_SECONDS
    : Math.max(
        modelLimits.minSeconds,
        GENERATE_VIDEO_SHORTEST_MODEL_MINIMUM_SECONDS
      );
};
