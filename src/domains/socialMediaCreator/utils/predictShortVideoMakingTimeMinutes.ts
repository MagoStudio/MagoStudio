export type PastShortVideoMakingTime = {
  videoMakingTimeMs: number;
  sceneCount: number;
};

export const DEFAULT_SHORT_VIDEO_MAKING_TIME_MINUTES = 10;

const MILLISECONDS_PER_MINUTE = 60_000;

const findMedian = (sortedValues: number[]) => {
  const middleIndex = Math.floor(sortedValues.length / 2);
  return sortedValues.length % 2 === 0
    ? (sortedValues[middleIndex - 1] + sortedValues[middleIndex]) / 2
    : sortedValues[middleIndex];
};

export const predictShortVideoMakingTimeMinutes = ({
  pastVideoMakingTimes,
  sceneCount
}: {
  pastVideoMakingTimes: PastShortVideoMakingTime[];
  sceneCount: number;
}): number => {
  const pastMakingTimesPerScene = pastVideoMakingTimes
    .filter((pastMakingTime) => pastMakingTime.sceneCount > 0)
    .map(
      (pastMakingTime) =>
        pastMakingTime.videoMakingTimeMs / pastMakingTime.sceneCount
    )
    .sort((first, second) => first - second);
  const hasPastMakingTimesToLearnFrom =
    pastMakingTimesPerScene.length > 0 && sceneCount > 0;
  if (!hasPastMakingTimesToLearnFrom)
    return DEFAULT_SHORT_VIDEO_MAKING_TIME_MINUTES;
  const predictedMakingTimeMs =
    findMedian(pastMakingTimesPerScene) * sceneCount;
  return Math.max(
    1,
    Math.ceil(predictedMakingTimeMs / MILLISECONDS_PER_MINUTE)
  );
};
