import { DraftRenderOptions } from "@domains/renders/types";
import { isFirstLastFrameVideoEngine } from "@domains/renders/utils/isFirstLastFrameVideoEngine";
import { HAPPY_WAN_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { VideoSettings } from "@models/video/types";

import {
  GENERATE_VIDEO_FPS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";
import { isDraftModeAvailableForGenerateVideoModel } from "./isDraftModeAvailableForGenerateVideoModel";
import { isRunmuxSeedanceGenerateVideoModel } from "./isRunmuxSeedanceGenerateVideoModel";

export const buildGenerateVideoRenderSettings = (
  {
    model,
    prompt,
    resolution,
    durationSeconds,
    aspectRatio,
    isSafetyOn,
    isDraftModeOn,
    isHappyWanPrimeSelected
  }: GenerateVideoFormValues,
  {
    isRunmuxSafeModeOptOutAvailableForUser,
    draftRenderOptions
  }: {
    isRunmuxSafeModeOptOutAvailableForUser: boolean;
    draftRenderOptions?: DraftRenderOptions | undefined;
  }
): VideoSettings => {
  const isDraftRenderRequested =
    isDraftModeOn &&
    isDraftModeAvailableForGenerateVideoModel(model, draftRenderOptions);
  const isHappyWanModelSelected = model === HAPPY_WAN_SHOT_RENDER_ENGINE;
  const doesModelTakeRunmuxSoundAndSafety =
    isRunmuxSeedanceGenerateVideoModel(model);

  return {
    mago_engine: GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].name,
    prompt:
      model === "minimax_h3_local"
        ? prompt.trim().replace(/@image(\d+)\b/gi, "<Picture $1>")
        : prompt.trim(),
    resolution:
      isDraftRenderRequested && draftRenderOptions
        ? draftRenderOptions.draft_resolution
        : resolution,
    ...(isFirstLastFrameVideoEngine(model)
      ? {}
      : { aspect_ratio: aspectRatio }),
    ...(doesModelTakeRunmuxSoundAndSafety
      ? {
          generate_audio: true,
          safe_mode: !isRunmuxSafeModeOptOutAvailableForUser || isSafetyOn
        }
      : {}),
    ...(isHappyWanModelSelected
      ? { generate_audio: true, prime: isHappyWanPrimeSelected }
      : {}),
    ...(isDraftRenderRequested ? { draft: true } : {}),
    durationInSeconds: durationSeconds,
    fps: GENERATE_VIDEO_FPS
  };
};
