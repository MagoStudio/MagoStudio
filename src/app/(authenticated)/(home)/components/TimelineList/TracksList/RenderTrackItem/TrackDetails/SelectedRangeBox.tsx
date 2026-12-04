import { useAdjustedFrameRange } from "@domains/renders/useAdjustedFrameRange";
import { useMaskRangeValidation } from "@domains/renders/useMaskRangeValidation";
import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { trackRangeAtom } from "@store/atoms/trackRangeAtom";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { cn, getClipPositionAndSize } from "@utils";
import { useAtomValue } from "jotai";

import { useTimelineTrackWidthPx } from "../../../hooks/useTimelineTrackWidthPx";
import { useIsRangeOutOfBounds } from "../../../TimePanel/RangeSlider/helpers/useIsRangeOutOfBounds";

export const SelectedRangeBox: React.FC = () => {
  const trackRange = useAtomValue(trackRangeAtom);
  const trackWidth = useTimelineTrackWidthPx();
  const shotMaxFrames = useShotMaxFrames();
  const { renderSettingsValuesAtom, selectedModelAtom } =
    useRenderSettingsAtoms();
  const renderSettingsValues = useAtomValue(renderSettingsValuesAtom);
  const selectedModel = useAtomValue(selectedModelAtom);

  const [rangeMin, rangeMax] = trackRange;

  const isOutOfBounds = useIsRangeOutOfBounds(rangeMin, rangeMax);
  const adjustedFrameRange = useAdjustedFrameRange();
  const maskRangeError = useMaskRangeValidation({
    selectedModelName: selectedModel.name,
    renderSettingsValues,
    rangeFrames: adjustedFrameRange
  });
  const hasError = isOutOfBounds || !!maskRangeError;

  if (!shotMaxFrames || rangeMin > rangeMax) return null;

  const { clipOffset, clipWidth } = getClipPositionAndSize(
    rangeMin,
    rangeMax - rangeMin,
    shotMaxFrames,
    trackWidth
  );
  return (
    <div
      data-testid="selected-frame-range"
      className={cn(
        "absolute top-[-3px] bottom-[-3px] pointer-events-none z-[1] border-4 rounded-lg",
        hasError ? "border-element-error" : "border-element-in-progress"
      )}
      style={{ left: clipOffset, width: clipWidth }}
    />
  );
};
