import { useInputTrackFrameRange } from "@domains/renders/useInputTrackFrameRange";
import { useInputTrack } from "@domains/track/useInputTrack";

export const useIsRangeOutOfBounds = (
  rangeMin: number,
  rangeMax: number
): boolean => {
  const { inputTrack } = useInputTrack();
  const getInputTrackRange = useInputTrackFrameRange();
  const { firstFrame, endFrameExclusive } = getInputTrackRange(inputTrack);

  return rangeMin < firstFrame || rangeMax >= endFrameExclusive;
};
