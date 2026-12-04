import { describe, expect, it } from "vitest";

import { findNearestShortEdgeTier } from "./findNearestShortEdgeTier";

const TIERS = [
  { tier: "small", shortEdgePx: 100 },
  { tier: "large", shortEdgePx: 300 }
] as const;

describe("findNearestShortEdgeTier", () => {
  it.each([
    [50, "small"],
    [190, "small"],
    [210, "large"],
    [900, "large"]
  ])("puts a %spx short edge in the %s tier", (shortEdgePx, tier) => {
    expect(findNearestShortEdgeTier(TIERS, shortEdgePx)).toBe(tier);
  });

  it("keeps the earlier tier on an exact tie", () => {
    expect(findNearestShortEdgeTier(TIERS, 200)).toBe("small");
  });
});
