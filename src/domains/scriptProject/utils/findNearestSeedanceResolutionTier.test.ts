import { describe, expect, it } from "vitest";

import { findNearestSeedanceResolutionTier } from "./findNearestSeedanceResolutionTier";

describe("findNearestSeedanceResolutionTier", () => {
  it.each([
    [360, "480p"],
    [480, "480p"],
    [720, "720p"],
    [768, "720p"],
    [1080, "1080p"],
    [2160, "1080p"]
  ])("puts a %spx short edge in the %s tier", (shortEdgePx, tier) => {
    expect(findNearestSeedanceResolutionTier(shortEdgePx)).toBe(tier);
  });

  it("keeps the lower tier on an exact tie", () => {
    expect(findNearestSeedanceResolutionTier(600)).toBe("480p");
  });
});
