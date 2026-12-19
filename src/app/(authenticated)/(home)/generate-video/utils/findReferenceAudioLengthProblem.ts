import { GenerateVideoReferenceAudioLimits } from "../constants";

import { roundToTenthOfSecond } from "./roundToTenthOfSecond";
import { sumReferenceAudioSeconds } from "./sumReferenceAudioSeconds";

export type ReferenceAudioLengthProblem = {
  translationKey:
    | "generate_video_page.reference_audio.total_too_long"
    | "generate_video_page.reference_audio.total_will_be_trimmed";
  translationValues: { totalSeconds: number; maxTotalSeconds: number };
  isGenerateBlocked: boolean;
};

export const findReferenceAudioLengthProblem = ({
  readyClipDurationsSeconds,
  limits
}: {
  readyClipDurationsSeconds: number[];
  limits: GenerateVideoReferenceAudioLimits;
}): ReferenceAudioLengthProblem | null => {
  const totalSeconds = sumReferenceAudioSeconds(readyClipDurationsSeconds);
  const maxTotalSeconds = limits.maxReferenceAudioTotalSeconds;
  if (totalSeconds <= maxTotalSeconds) return null;
  const translationValues = {
    totalSeconds: roundToTenthOfSecond(totalSeconds),
    maxTotalSeconds
  };
  if (limits.isLongerReferenceAudioTrimmedToFit) {
    return {
      translationKey:
        "generate_video_page.reference_audio.total_will_be_trimmed",
      translationValues,
      isGenerateBlocked: false
    };
  }
  return {
    translationKey: "generate_video_page.reference_audio.total_too_long",
    translationValues,
    isGenerateBlocked: true
  };
};
