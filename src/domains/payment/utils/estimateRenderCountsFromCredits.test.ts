import { describe, expect, it } from "vitest";

import { estimateRenderCountsFromCredits } from "./estimateRenderCountsFromCredits";

describe("estimateRenderCountsFromCredits", () => {
  it.each([
    [5_000, 5, 26],
    [20_000, 20, 105],
    [150_000, 150, 789],
    [0, 0, 0]
  ])(
    "%i credits buy %i videos and %i images",
    (credits, expectedVideos, expectedImages) => {
      expect(estimateRenderCountsFromCredits(credits)).toEqual({
        videos: expectedVideos,
        images: expectedImages
      });
    }
  );
});
