import type { useSnapWholeSecondFrameRange } from "@domains/renders/useSnapWholeSecondFrameRange";
import { useRef } from "react";

import { snapToClosestValidBounds } from "./snapToClosestValidBounds";

interface UseTrackDragProps {
  snapRange: ReturnType<typeof useSnapWholeSecondFrameRange>;
  trackRange: [number, number];
  shotMaxFrames: number;
  sliderRef: React.RefObject<HTMLDivElement | null>;
  onRangeChange: (range: [number, number]) => void;
  onFrameChange: (frame: number) => void;
}

export const useTrackDrag = ({
  snapRange,
  trackRange,
  shotMaxFrames,
  sliderRef,
  onRangeChange,
  onFrameChange
}: UseTrackDragProps) => {
  const drag = useRef<{
    clientX: number;
    railWidth: number;
    range: [number, number];
  } | null>(null);
  const handleTrackDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const railWidth = sliderRef.current?.getBoundingClientRect().width;
    if (!railWidth) return;
    drag.current = { clientX: event.clientX, railWidth, range: trackRange };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handleTrackDragEnd = () => {
    drag.current = null;
  };
  const handleTrackDragMove = (event: React.PointerEvent) => {
    if (!event.isPrimary || !drag.current) return;
    event.stopPropagation();
    const {
      clientX,
      railWidth,
      range: [start, end]
    } = drag.current;
    const deltaFrames = Math.round(
      ((event.clientX - clientX) / railWidth) * (shotMaxFrames + 1)
    );
    const movedRange: [number, number] = [
      start + deltaFrames,
      end + deltaFrames
    ];
    const range = snapRange
      ? snapRange(movedRange, "move")
      : snapToClosestValidBounds(movedRange, 0, shotMaxFrames);
    onFrameChange(range[0]);
    onRangeChange(range);
  };
  return {
    handleTrackDragStart,
    handleTrackDragEnd,
    handleTrackDragMove
  };
};
