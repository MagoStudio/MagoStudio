import { useRenderDurationLimits } from "@domains/renders/useRenderDurationLimits";
import { getAdjustedFrameRange } from "@domains/renders/utils/getAdjustedFrameRange";
import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { trackRangeAtom } from "@store/atoms/trackRangeAtom";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue } from "jotai";

import { useSnapWholeSecondFrameRange } from "./useSnapWholeSecondFrameRange";

export const useAdjustedFrameRange = (): [number, number] => {
  const trackRange = useAtomValue(trackRangeAtom);
  const shotMaxFrames = useShotMaxFrames();
  const { renderSettingsValuesAtom } = useRenderSettingsAtoms();
  const renderSettingsValues = useAtomValue(renderSettingsValuesAtom);
  const durationLimits = useRenderDurationLimits();
  const snapRange = useSnapWholeSecondFrameRange(durationLimits);
  if (snapRange) return snapRange(trackRange);

  return getAdjustedFrameRange({
    trackRange,
    shotMaxFrames,
    minFrames: durationLimits.minFrames,
    isInterpolationEnabled: !!renderSettingsValues.enable_interpolation
  });
};
