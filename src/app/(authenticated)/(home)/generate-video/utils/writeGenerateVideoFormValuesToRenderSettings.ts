import { VideoEngine, VideoSettings } from "@models/video/types";

import { GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL } from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const writeGenerateVideoFormValuesToRenderSettings = <
  StoredRenderSettings extends {
    selectedModelName?: VideoEngine;
    values: VideoSettings;
  }
>(
  storedRenderSettings: StoredRenderSettings,
  {
    model,
    prompt,
    resolution,
    durationSeconds,
    aspectRatio,
    isSafetyOn,
    isDraftModeOn,
    isHappyWanPrimeSelected
  }: GenerateVideoFormValues
): StoredRenderSettings => {
  const engine = GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].name;
  return {
    ...storedRenderSettings,
    selectedModelName: engine,
    values: {
      ...storedRenderSettings.values,
      mago_engine: engine,
      prompt,
      resolution,
      durationInSeconds: durationSeconds,
      aspect_ratio: aspectRatio,
      safe_mode: isSafetyOn,
      draft: isDraftModeOn,
      prime: isHappyWanPrimeSelected
    }
  };
};
