import { describe, expect, it } from "vitest";

import { findShortEdgePxOfMinimaxResolution } from "./findShortEdgePxOfMinimaxResolution";

describe("findShortEdgePxOfMinimaxResolution", () => {
  it.each([
    ["480P", 480],
    ["768P", 768],
    ["1080P", 1080]
  ])("reads %s as a %spx short edge", (resolution, shortEdgePx) => {
    expect(findShortEdgePxOfMinimaxResolution(resolution)).toBe(shortEdgePx);
  });

  it.each([undefined, "720p", 768])(
    "falls back to 768P for %s",
    (unknownResolution) => {
      expect(findShortEdgePxOfMinimaxResolution(unknownResolution)).toBe(768);
    }
  );
});
