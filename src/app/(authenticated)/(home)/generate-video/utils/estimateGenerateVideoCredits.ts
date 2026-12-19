import { DraftRenderOptions } from "@domains/renders/types";
import { deriveFrameRangeFromDuration } from "@domains/renders/utils/deriveFrameRangeFromDuration";
import { getFrameRangeLength } from "@domains/renders/utils/getFrameRangeLength";
import { estimateMinimaxH3MaxCredits } from "@models/video/minimaxH3MaxModel";

import {
  GENERATE_VIDEO_FPS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";

import { buildGenerateVideoRenderSettings } from "./buildGenerateVideoRenderSettings";
import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  GenerateVideoFormValues
} from "./generateVideoFormSchema";

export const estimateGenerateVideoCredits = (
  generateVideoFormValues: Pick<
    GenerateVideoFormValues,
    "model" | "resolution" | "durationSeconds"
  > &
    Partial<
      Pick<GenerateVideoFormValues, "isDraftModeOn" | "isHappyWanPrimeSelected">
    >,
  referenceImageSizes: ([number, number] | null)[] = [],
  draftRenderOptions?: DraftRenderOptions,
  referenceAudioSeconds = 0
): number => {
  if (generateVideoFormValues.model === "minimax_h3_max")
    return estimateMinimaxH3MaxCredits(
      generateVideoFormValues.resolution,
      generateVideoFormValues.durationSeconds * GENERATE_VIDEO_FPS,
      referenceImageSizes,
      referenceAudioSeconds
    );
  const renderSettings = buildGenerateVideoRenderSettings(
    {
      ...GENERATE_VIDEO_FORM_DEFAULT_VALUES,
      ...generateVideoFormValues
    },
    { isRunmuxSafeModeOptOutAvailableForUser: false, draftRenderOptions }
  );
  const frameRange = deriveFrameRangeFromDuration(
    generateVideoFormValues.durationSeconds,
    GENERATE_VIDEO_FPS
  );

  return GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[
    generateVideoFormValues.model
  ].calcEstimatedRenderTime(renderSettings, getFrameRangeLength(frameRange))
    .impactToShow;
};
