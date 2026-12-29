import { useSelectedTracks } from "@domains/track/useSelectedTracks";
import { LayerType } from "@schemas/layer";
import { videoElementRefsAtom } from "@store/atoms";
import { getSelectedTracksIntersection } from "@utils";
import { useAtomValue } from "jotai";

import { isLocalApp } from "@/platform/localDesktop";

export const useGlobalPlayableFrameRange = () => {
  const { data: selectedTracks } = useSelectedTracks();
  const globalPlayableFrameRange = (() => {
    const range = getSelectedTracksIntersection(selectedTracks);
    return range
      ? {
          start: range[0],
          end: range[1]
        }
      : {
          start: Infinity,
          end: -Infinity
        };
  })();
  const videos = useAtomValue(videoElementRefsAtom);
  const playbackClock =
    isLocalApp &&
    selectedTracks.length === 1 &&
    selectedTracks[0].type === LayerType.RENDER
      ? videos[selectedTracks[0].id]
      : null;
  return { globalPlayableFrameRange, playbackClock };
};
