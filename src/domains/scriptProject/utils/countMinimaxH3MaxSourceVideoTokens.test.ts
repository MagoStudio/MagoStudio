import { describe, expect, it } from "vitest";

import { countMinimaxH3MaxSourceVideoTokens } from "./countMinimaxH3MaxSourceVideoTokens";

describe("countMinimaxH3MaxSourceVideoTokens", () => {
  it.each([
    ["480P", 48, 4680],
    ["768P", 120, 32256],
    ["1080P", 360, 102816]
  ] as const)(
    "reads fal's published %s point at %s frames",
    (resolutionTier, sourceVideoFrames, tokens) => {
      expect(
        countMinimaxH3MaxSourceVideoTokens({
          sourceVideoFrames,
          resolutionTier
        })
      ).toBe(tokens);
    }
  );

  it("is proportional below the first point", () => {
    expect(
      countMinimaxH3MaxSourceVideoTokens({
        sourceVideoFrames: 24,
        resolutionTier: "768P"
      })
    ).toBe(6048);
  });

  it("interpolates linearly between points", () => {
    expect(
      countMinimaxH3MaxSourceVideoTokens({
        sourceVideoFrames: 180,
        resolutionTier: "768P"
      })
    ).toBe(49896);
  });

  it("extrapolates past the last point", () => {
    expect(
      countMinimaxH3MaxSourceVideoTokens({
        sourceVideoFrames: 480,
        resolutionTier: "480P"
      })
    ).toBe(53430);
  });

  it("counts nothing without a track", () => {
    expect(
      countMinimaxH3MaxSourceVideoTokens({
        sourceVideoFrames: 0,
        resolutionTier: "768P"
      })
    ).toBe(0);
  });
});
