import { RenderSource } from "@domains/renders/types";
import { isFirstLastFrameVideoEngine } from "@domains/renders/utils/isFirstLastFrameVideoEngine";

import { GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL } from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const isFirstFrameMissing = (
  sources: RenderSource[],
  model: GenerateVideoFormValues["model"]
) =>
  isFirstLastFrameVideoEngine(model) &&
  !sources.some((source) => source.type === "first_frame" && !!source.asset_id);

export const selectGenerateVideoSourcesForModel = (
  sources: RenderSource[],
  model: GenerateVideoFormValues["model"]
): RenderSource[] => {
  if (!isFirstLastFrameVideoEngine(model)) {
    const isReferenceAudioAvailableForModel =
      GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL[model] !== undefined;
    return sources.filter(
      (source) =>
        source.type === "reference_frame" ||
        (isReferenceAudioAvailableForModel && source.type === "reference_audio")
    );
  }
  const firstFrame = sources.find((source) => source.type === "first_frame");
  const lastFrame = sources.find((source) => source.type === "last_frame");
  return [firstFrame, lastFrame].filter(
    (source): source is RenderSource => source !== undefined
  );
};

const isFrameSource = (source: RenderSource) =>
  source.type === "first_frame" || source.type === "last_frame";

export const replaceGenerateVideoSourcesOfModel = (
  currentSources: RenderSource[],
  pastedSources: RenderSource[],
  model: GenerateVideoFormValues["model"]
): RenderSource[] => {
  const isFirstLastFrameModel = isFirstLastFrameVideoEngine(model);
  if (isFirstLastFrameModel && pastedSources.length === 0) {
    return currentSources;
  }
  return [
    ...currentSources.filter(
      (source) => isFrameSource(source) !== isFirstLastFrameModel
    ),
    ...pastedSources
  ];
};
