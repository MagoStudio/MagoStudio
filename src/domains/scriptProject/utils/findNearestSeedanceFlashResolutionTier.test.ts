import { describe, expect, it } from "vitest";

import { findNearestSeedanceFlashResolutionTier } from "./findNearestSeedanceFlashResolutionTier";

describe("findNearestSeedanceFlashResolutionTier", () => {
  it.each([
    [480, "480p"],
    [600, "480p"],
    [720, "720p"],
    [768, "720p"],
    [1080, "720p"]
  ] as const)("maps a %spx short edge to %s", (shortEdgePx, tier) => {
    expect(findNearestSeedanceFlashResolutionTier(shortEdgePx)).toBe(tier);
  });
});
