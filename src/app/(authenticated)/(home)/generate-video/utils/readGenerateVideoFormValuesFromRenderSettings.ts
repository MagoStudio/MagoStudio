import { RenderSource } from "@domains/renders/types";
import { VideoSettings } from "@models/video/types";

import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  GenerateVideoFormValues,
  generateVideoFormSchema
} from "./generateVideoFormSchema";
import { resolveGenerateVideoDurationSecondsForModel } from "./resolveGenerateVideoDurationSecondsForModel";
import { resolveGenerateVideoResolutionForModel } from "./resolveGenerateVideoResolutionForModel";
import { restoreReferenceTagsInGenerateVideoPrompt } from "./restoreReferenceTagsInGenerateVideoPrompt";

type StoredRenderSettings = {
  selectedModelName?: string;
  values: VideoSettings;
  sources?: RenderSource[];
};

export const readGenerateVideoFormValuesFromRenderSettings = (
  { selectedModelName, values, sources = [] }: StoredRenderSettings,
  defaultPrompt: string
): GenerateVideoFormValues => {
  const storedModel =
    generateVideoFormSchema.shape.model.safeParse(selectedModelName);
  const hasGenerateVideoPanelSavedSettings =
    values.durationInSeconds !== undefined;
  if (!storedModel.success || !hasGenerateVideoPanelSavedSettings) {
    return { ...GENERATE_VIDEO_FORM_DEFAULT_VALUES, prompt: defaultPrompt };
  }

  const storedResolution = generateVideoFormSchema.shape.resolution.safeParse(
    values.resolution
  );
  const storedDurationSeconds =
    generateVideoFormSchema.shape.durationSeconds.safeParse(
      values.durationInSeconds
    );
  const storedAspectRatio = generateVideoFormSchema.shape.aspectRatio.safeParse(
    values.aspect_ratio
  );

  return {
    model: storedModel.data,
    prompt:
      typeof values.prompt === "string"
        ? restoreReferenceTagsInGenerateVideoPrompt({
            model: storedModel.data,
            prompt: values.prompt,
            attachedSources: sources
          })
        : defaultPrompt,
    resolution: storedResolution.success
      ? resolveGenerateVideoResolutionForModel({
          model: storedModel.data,
          resolution: storedResolution.data
        })
      : GENERATE_VIDEO_FORM_DEFAULT_VALUES.resolution,
    durationSeconds: storedDurationSeconds.success
      ? resolveGenerateVideoDurationSecondsForModel({
          model: storedModel.data,
          durationSeconds: storedDurationSeconds.data
        })
      : GENERATE_VIDEO_FORM_DEFAULT_VALUES.durationSeconds,
    aspectRatio: storedAspectRatio.success
      ? storedAspectRatio.data
      : GENERATE_VIDEO_FORM_DEFAULT_VALUES.aspectRatio,
    isSafetyOn:
      typeof values.safe_mode === "boolean"
        ? values.safe_mode
        : GENERATE_VIDEO_FORM_DEFAULT_VALUES.isSafetyOn,
    isDraftModeOn:
      typeof values.draft === "boolean"
        ? values.draft
        : GENERATE_VIDEO_FORM_DEFAULT_VALUES.isDraftModeOn,
    isHappyWanPrimeSelected:
      typeof values.prime === "boolean"
        ? values.prime
        : GENERATE_VIDEO_FORM_DEFAULT_VALUES.isHappyWanPrimeSelected
  };
};
