import { VideoSettings } from "@models/video/types";

import {
  GENERATE_VIDEO_FPS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const buildGenerateVideoRenderSettings = (
  {
    model,
    prompt,
    resolution,
    durationSeconds,
    aspectRatio,
    isSafetyOn
  }: GenerateVideoFormValues,
  {
    isRunmuxSafeModeOptOutAvailableForUser
  }: { isRunmuxSafeModeOptOutAvailableForUser: boolean }
): VideoSettings => ({
  mago_engine: GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].name,
  prompt:
    model === "minimax_h3_local"
      ? prompt.trim().replace(/@image(\d+)\b/gi, "<Picture $1>")
      : prompt.trim(),
  resolution,
  aspect_ratio: aspectRatio,
  ...(model === "minimax_h3_max" || model === "minimax_h3_local"
    ? {}
    : {
        generate_audio: true,
        safe_mode: !isRunmuxSafeModeOptOutAvailableForUser || isSafetyOn
      }),
  durationInSeconds: durationSeconds,
  fps: GENERATE_VIDEO_FPS
});
