import { describe, expect, it } from "vitest";

import { resolveTimelineWidthsPx } from "./resolveTimelineWidthsPx";

describe("resolveTimelineWidthsPx", () => {
  it("matches today's fixed widths at 620 px", () => {
    expect(resolveTimelineWidthsPx(620)).toEqual({
      timelineWidthPx: 620,
      timelineContainerWidthPx: 536,
      timelineToolsWidthPx: 520,
      trackWidthWithoutBorderPx: 512
    });
  });

  it("scales every inner width down with the block", () => {
    expect(resolveTimelineWidthsPx(150)).toEqual({
      timelineWidthPx: 150,
      timelineContainerWidthPx: 66,
      timelineToolsWidthPx: 50,
      trackWidthWithoutBorderPx: 42
    });
  });
});
