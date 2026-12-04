import { useInputTrack } from "@domains/track/useInputTrack";
import { useFpsForShot } from "@domains/videoPlayer/useFpsForShot";
import { ComputedRenderLimits } from "@models/video/types";

import { useInputTrackFrameRange } from "./useInputTrackFrameRange";
import { snapWholeSecondFrameRange } from "./utils/snapWholeSecondFrameRange";

export const useSnapWholeSecondFrameRange = ({
  wholeSecondsOnly,
  minSeconds,
  maxSeconds
}: ComputedRenderLimits) => {
  const { inputTrack } = useInputTrack();
  const getInputTrackRange = useInputTrackFrameRange();
  const { fps } = useFpsForShot();
  if (!wholeSecondsOnly || minSeconds === undefined || maxSeconds === undefined)
    return undefined;
  const bounds = getInputTrackRange(inputTrack);
  return (range: [number, number], edit?: "start" | "end" | "move") =>
    snapWholeSecondFrameRange(range, bounds, fps, minSeconds, maxSeconds, edit);
};
