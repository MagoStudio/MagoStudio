const TRACK_WIDGET_COLUMN_WIDTH_PX = 84;
const TIMELINE_TOOLS_HORIZONTAL_PADDING_PX = 16;
const TRACK_BORDER_AND_SCROLLBAR_GUTTER_PX = 8;

export const resolveTimelineWidthsPx = (timelineWidthPx: number) => {
  const timelineContainerWidthPx =
    timelineWidthPx - TRACK_WIDGET_COLUMN_WIDTH_PX;
  const timelineToolsWidthPx =
    timelineContainerWidthPx - TIMELINE_TOOLS_HORIZONTAL_PADDING_PX;

  return {
    timelineWidthPx,
    timelineContainerWidthPx,
    timelineToolsWidthPx,
    trackWidthWithoutBorderPx:
      timelineToolsWidthPx - TRACK_BORDER_AND_SCROLLBAR_GUTTER_PX
  };
};
