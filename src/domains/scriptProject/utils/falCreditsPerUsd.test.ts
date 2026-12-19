import { describe, expect, it } from "vitest";

import { FAL_CREDITS_PER_USD } from "./falCreditsPerUsd";

describe("FAL_CREDITS_PER_USD", () => {
  it("matches the backend's rate of Seedance 2 720p credits per second over its fal price, about 2039.24", () => {
    expect(FAL_CREDITS_PER_USD).toBeCloseTo(2039.2416, 4);
  });
});
