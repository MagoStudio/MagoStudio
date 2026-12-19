import { describe, expect, it } from "vitest";

import { sumReferenceAudioSeconds } from "./sumReferenceAudioSeconds";

describe("sumReferenceAudioSeconds", () => {
  it("adds the clip lengths without rounding", () => {
    expect(sumReferenceAudioSeconds([10.02, 5.02])).toBeCloseTo(15.04);
  });

  it("is 0 with no clip", () => {
    expect(sumReferenceAudioSeconds([])).toBe(0);
  });
});
