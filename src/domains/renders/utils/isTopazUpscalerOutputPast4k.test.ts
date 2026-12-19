import { describe, expect, it } from "vitest";

import { isTopazUpscalerOutputPast4k } from "./isTopazUpscalerOutputPast4k";

describe("isTopazUpscalerOutputPast4k", () => {
  it.each([
    { sourceWidth: 1280, sourceHeight: 720, upscaleFactor: 4, isPast: true },
    { sourceWidth: 1080, sourceHeight: 1920, upscaleFactor: 4, isPast: true },
    { sourceWidth: 1920, sourceHeight: 1080, upscaleFactor: 2, isPast: false },
    { sourceWidth: 2560, sourceHeight: 1080, upscaleFactor: 2, isPast: true },
    { sourceWidth: 1280, sourceHeight: 720, upscaleFactor: 2, isPast: false },
    { sourceWidth: 960, sourceHeight: 540, upscaleFactor: 4, isPast: false }
  ])(
    "$sourceWidth x $sourceHeight at x$upscaleFactor is past 4K: $isPast",
    ({ sourceWidth, sourceHeight, upscaleFactor, isPast }) => {
      expect(
        isTopazUpscalerOutputPast4k({
          sourceWidth,
          sourceHeight,
          upscaleFactor
        })
      ).toBe(isPast);
    }
  );

  it("does not block while the source size is unknown", () => {
    expect(
      isTopazUpscalerOutputPast4k({
        sourceWidth: undefined,
        sourceHeight: 720,
        upscaleFactor: 4
      })
    ).toBe(false);
  });
});
