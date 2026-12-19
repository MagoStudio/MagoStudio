import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { useSeekShotTimelineToFrame } from "@domains/videoPlayer/useSeekShotTimelineToFrame";
import { currentVideoFrameAtom } from "@store/atoms";
import { useAtomValue } from "jotai";

export const useHandleFrameNavigation = () => {
  const currentVideoFrame = useAtomValue(currentVideoFrameAtom);
  const { seekShotTimelineToFrame } = useSeekShotTimelineToFrame();
  const shotMaxFrames = useShotMaxFrames();

  const handleFrameNavigation = (direction: "left" | "right") => {
    const currentFrame = currentVideoFrame ?? 0;
    const newFrame = direction === "left" ? currentFrame - 1 : currentFrame + 1;

    const clampedFrame = Math.max(0, Math.min(newFrame, shotMaxFrames));

    seekShotTimelineToFrame(clampedFrame);
  };

  return handleFrameNavigation;
};
