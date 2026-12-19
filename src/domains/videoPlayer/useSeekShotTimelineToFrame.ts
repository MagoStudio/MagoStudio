import { currentVideoFrameAtom, isPlayingAtom } from "@store/atoms";
import { useSetAtom } from "jotai";

export const useSeekShotTimelineToFrame = () => {
  const setIsPlaying = useSetAtom(isPlayingAtom);
  const setCurrentVideoFrame = useSetAtom(currentVideoFrameAtom);

  const stopShotTimelinePlayback = () => {
    setIsPlaying(false);
  };

  const seekShotTimelineToFrame = (frame: number) => {
    setIsPlaying(false);
    setCurrentVideoFrame(frame);
  };

  return { seekShotTimelineToFrame, stopShotTimelinePlayback };
};
