import { describe, expect, it } from "vitest";

import { findNearestNamedAspectRatioOfInputVideo } from "./findNearestNamedAspectRatioOfInputVideo";

describe("findNearestNamedAspectRatioOfInputVideo", () => {
  it.each([
    [1920, 1080, "16:9"],
    [1080, 1920, "9:16"],
    [1024, 1024, "1:1"],
    [1440, 1080, "4:3"],
    [2560, 1080, "21:9"],
    [1080, 1350, "3:4"]
  ])("reads a %sx%s Track as %s", (width, height, namedAspectRatio) => {
    expect(
      findNearestNamedAspectRatioOfInputVideo({
        inputVideoWidth: width,
        inputVideoHeight: height
      })
    ).toBe(namedAspectRatio);
  });

  it("names nothing while the Track's size is unknown", () => {
    expect(findNearestNamedAspectRatioOfInputVideo({})).toBeUndefined();
    expect(
      findNearestNamedAspectRatioOfInputVideo({
        inputVideoWidth: 0,
        inputVideoHeight: 1080
      })
    ).toBeUndefined();
  });
});
