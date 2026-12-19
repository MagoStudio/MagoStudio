/* oxlint-disable custom-react/no-use-effect -- legitimate useEffect for external sync */

import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { useSeekShotTimelineToFrame } from "@domains/videoPlayer/useSeekShotTimelineToFrame";
import { trackingWithProjectId } from "@hooks/tracking/trackingUtils";
import { currentVideoFrameAtom, isPlayingAtom } from "@store/atoms";
import { cn } from "@utils";
import { useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";

import { useTimelineTrackWidthPx } from "../../hooks/useTimelineTrackWidthPx";

export const Cursor: React.FC = () => {
  const [isDragging, setIsDragging] = useState(false);
  const selectedProjectId = useSelectedProjectId();
  const shotMaxFrames = useShotMaxFrames();
  const trackWidth = useTimelineTrackWidthPx();
  const frameCount = shotMaxFrames + 1;
  const isPlaying = useAtomValue(isPlayingAtom);
  const currentVideoFrame = useAtomValue(currentVideoFrameAtom);
  const { seekShotTimelineToFrame, stopShotTimelinePlayback } =
    useSeekShotTimelineToFrame();

  const containerRef = useRef<HTMLInputElement>(null);

  const position = (currentVideoFrame / frameCount) * trackWidth;

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const fraction = (e.clientX - containerRect.left) / containerRect.width;
      seekShotTimelineToFrame(
        Math.max(0, Math.min(shotMaxFrames, Math.round(fraction * frameCount)))
      );
    };

    const handleMouseUp = () => setIsDragging(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, frameCount, seekShotTimelineToFrame, shotMaxFrames]);

  const handleMouseDown = (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    stopShotTimelinePlayback();
    setIsDragging(true);

    trackingWithProjectId.timelineActions.playhead(
      currentVideoFrame,
      selectedProjectId
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative z-40 h-0"
      style={{ width: trackWidth }}
    >
      <div
        className={cn(
          "absolute -top-2 bottom-0 h-screen w-0.5",
          isPlaying ? "bg-glyph-error" : "bg-glyph-action-secondary"
        )}
        style={{
          left: position
        }}
        onMouseDown={handleMouseDown}
        data-testid="Playhead cursor line"
      >
        <div
          className="relative h-0 w-0"
          style={{
            cursor: isDragging ? "auto" : "ew-resize"
          }}
        >
          <div
            className={cn(
              "absolute top-0 -left-[5px] h-4 w-cursor",
              isPlaying ? "bg-glyph-error" : "bg-glyph-action-secondary"
            )}
            style={{
              clipPath: "polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%)"
            }}
          />
        </div>
      </div>
    </div>
  );
};
