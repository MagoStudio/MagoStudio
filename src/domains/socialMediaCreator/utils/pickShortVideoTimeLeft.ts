export type ShortVideoTimeLeft =
  | { timeLeftKind: "minutesLeft"; minutesLeft: number }
  | { timeLeftKind: "underAMinute" }
  | { timeLeftKind: "overPrediction" };

const MILLISECONDS_PER_MINUTE = 60_000;

export const pickShortVideoTimeLeft = ({
  predictedVideoMakingTimeMinutes,
  videoMakingElapsedMs
}: {
  predictedVideoMakingTimeMinutes: number;
  videoMakingElapsedMs: number;
}): ShortVideoTimeLeft => {
  const videoMakingRemainingMs =
    predictedVideoMakingTimeMinutes * MILLISECONDS_PER_MINUTE -
    Math.max(0, videoMakingElapsedMs);
  const isPredictionPassed = videoMakingRemainingMs <= 0;
  if (isPredictionPassed) return { timeLeftKind: "overPrediction" };
  const isUnderAMinuteLeft = videoMakingRemainingMs < MILLISECONDS_PER_MINUTE;
  if (isUnderAMinuteLeft) return { timeLeftKind: "underAMinute" };
  return {
    timeLeftKind: "minutesLeft",
    minutesLeft: Math.ceil(videoMakingRemainingMs / MILLISECONDS_PER_MINUTE)
  };
};
