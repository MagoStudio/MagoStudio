import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { trackRangeAtom } from "@store/atoms/trackRangeAtom";
import { getClipPositionAndSize } from "@utils";
import { useAtomValue } from "jotai";

import { useTimelineTrackWidthPx } from "../../../hooks/useTimelineTrackWidthPx";

export const TrackRangeOverlay: React.FC = () => {
  const trackRange = useAtomValue(trackRangeAtom);
  const trackWidth = useTimelineTrackWidthPx();
  const shotMaxFrames = useShotMaxFrames();

  const [rangeMin, rangeMax] = trackRange;

  if (!shotMaxFrames || rangeMin > rangeMax) return null;

  const { clipOffset: rangeStart, clipWidth: rangeWidth } =
    getClipPositionAndSize(
      rangeMin,
      rangeMax - rangeMin,
      shotMaxFrames,
      trackWidth
    );
  const rangeEnd = rangeStart + rangeWidth;

  return (
    <>
      <div
        data-testid="frame-range-overlay"
        className="absolute top-[20px] bottom-0 bg-[rgba(217,_217,_217,_0.04)] pointer-events-none z-30 h-lvh"
        style={{
          left: `${rangeStart}px`,
          width: `${rangeWidth}px`
        }}
      />
      <div
        className="absolute top-[21px] bg-glyph-stroke-2 pointer-events-none z-30 w-px min-h-lvh"
        style={{
          left: `${rangeStart}px`
        }}
      />
      <div
        className="absolute top-[21px] bg-glyph-stroke-2 pointer-events-none z-30 w-px min-h-lvh"
        style={{
          left: `${rangeEnd}px`
        }}
      />
    </>
  );
};
