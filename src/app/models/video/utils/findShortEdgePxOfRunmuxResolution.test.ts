import { describe, expect, it } from "vitest";

import { findShortEdgePxOfRunmuxResolution } from "./findShortEdgePxOfRunmuxResolution";

describe("findShortEdgePxOfRunmuxResolution", () => {
  it.each([
    ["480p", 480],
    ["720p", 720],
    ["1080p", 1080]
  ])("reads %s as a %spx short edge", (resolution, shortEdgePx) => {
    expect(findShortEdgePxOfRunmuxResolution(resolution)).toBe(shortEdgePx);
  });

  it.each([undefined, "4k", 720])(
    "falls back to 720p for %s",
    (unknownResolution) => {
      expect(findShortEdgePxOfRunmuxResolution(unknownResolution)).toBe(720);
    }
  );
});
