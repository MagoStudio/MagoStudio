import { TimelineList } from "@home/components/TimelineList";
import { TimelineTrackWidthContext } from "@home/components/TimelineList/TimelineTrackWidthContext";
import { resolveTimelineWidthsPx } from "@home/components/TimelineList/utils/resolveTimelineWidthsPx";
import { useRef } from "react";
import { useResizeObserver } from "usehooks-ts";

const PREFERRED_TIMELINE_BLOCK_WIDTH_PX = 620;

export const GenerateVideoTimelineBlock: React.FC = () => {
  const timelineBlockRef = useRef<HTMLDivElement>(null);
  const { width: measuredTimelineBlockWidthPx } = useResizeObserver({
    ref: timelineBlockRef as React.RefObject<HTMLDivElement>,
    box: "border-box"
  });
  const timelineWidths = resolveTimelineWidthsPx(
    measuredTimelineBlockWidthPx ?? PREFERRED_TIMELINE_BLOCK_WIDTH_PX
  );

  const timelineBlockStyle = {
    flex: `0 1 ${PREFERRED_TIMELINE_BLOCK_WIDTH_PX}px`,
    "--height-secondary-navbar": "0px",
    "--width-timeline": `${timelineWidths.timelineWidthPx}px`,
    "--width-timeline-container": `${timelineWidths.timelineContainerWidthPx}px`,
    "--width-timeline-tools": `${timelineWidths.timelineToolsWidthPx}px`
  } as React.CSSProperties;

  return (
    <div
      ref={timelineBlockRef}
      className="h-full min-w-[150px] overflow-hidden isolate"
      style={timelineBlockStyle}
    >
      <TimelineTrackWidthContext.Provider
        value={timelineWidths.trackWidthWithoutBorderPx}
      >
        <TimelineList />
      </TimelineTrackWidthContext.Provider>
    </div>
  );
};
