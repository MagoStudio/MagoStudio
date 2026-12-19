import { VideoSettings } from "@models/video/types";

import {
  GENERATE_VIDEO_FPS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";

import { generateVideoFormSchema } from "./generateVideoFormSchema";

export const estimateFinalizeDraftCredits = ({
  draftRenderSettings,
  finalResolution
}: {
  draftRenderSettings: VideoSettings | undefined;
  finalResolution: string;
}): number | undefined => {
  const draftModel = generateVideoFormSchema.shape.model.safeParse(
    draftRenderSettings?.mago_engine
  );
  if (!draftRenderSettings || !draftModel.success) return undefined;
  const draftDurationSeconds =
    typeof draftRenderSettings.durationInSeconds === "number"
      ? draftRenderSettings.durationInSeconds
      : 0;

  return GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[
    draftModel.data
  ].calcEstimatedRenderTime(
    { ...draftRenderSettings, resolution: finalResolution },
    draftDurationSeconds * GENERATE_VIDEO_FPS
  ).impactToShow;
};
