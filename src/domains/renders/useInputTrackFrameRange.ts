import { resolveShotMaxFrames } from "@domains/shot/utils/resolveShotMaxFrames";
import { useFilteredAndSortedTracks } from "@domains/track/useFilteredAndSortedTracks";
import { frameRangeOf } from "@domains/track/utils/frameCoordinates";
import { getTrackFrameBoundsAtFps } from "@domains/track/utils/frameCoordinates/getTrackFrameBoundsAtFps";
import { useFpsForShot } from "@domains/videoPlayer/useFpsForShot";
import { isTimeBasedDurationLimits } from "@models/video/types";
import { Layer } from "@schemas/layer";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue } from "jotai";

import type { InputTrackFrameBounds } from "./types";

export const useInputTrackFrameRange = () => {
  const { selectedModelAtom } = useRenderSettingsAtoms();
  const { modelLimits } = useAtomValue(selectedModelAtom).renderDurationLimits;
  const { data } = useFilteredAndSortedTracks();
  const { fps } = useFpsForShot();
  const shotEnd = resolveShotMaxFrames(data);

  return (track: Layer | undefined): InputTrackFrameBounds => {
    if (
      !isTimeBasedDurationLimits(modelLimits) ||
      !modelLimits.wholeSecondsOnly
    ) {
      const [first, last] = track ? frameRangeOf(track) : [0, 0];
      return { firstFrame: first, endFrameExclusive: last + 1 };
    }

    const source = track ?? data.videoTrack;
    if (!source) return { firstFrame: 0, endFrameExclusive: shotEnd + 1 };
    return getTrackFrameBoundsAtFps(source, fps, shotEnd);
  };
};
