import { describe, expect, it } from "vitest";

import { clampSoundtrackDurationSeconds } from "./clampSoundtrackDurationSeconds";

const limits = { minSeconds: 3, maxSeconds: 600 };

describe("clampSoundtrackDurationSeconds", () => {
  it("keeps a cut length the backend accepts", () => {
    expect(
      clampSoundtrackDurationSeconds({ cutDurationSeconds: 42, ...limits })
    ).toBe(42);
  });

  it("raises a cut shorter than the minimum to the minimum", () => {
    expect(
      clampSoundtrackDurationSeconds({ cutDurationSeconds: 1.5, ...limits })
    ).toBe(3);
  });

  it("lowers a cut longer than the maximum to the maximum", () => {
    expect(
      clampSoundtrackDurationSeconds({ cutDurationSeconds: 900, ...limits })
    ).toBe(600);
  });
});
