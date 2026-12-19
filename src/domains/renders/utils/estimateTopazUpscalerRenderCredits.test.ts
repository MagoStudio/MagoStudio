import { describe, expect, it } from "vitest";

import { estimateTopazUpscalerRenderCredits } from "./estimateTopazUpscalerRenderCredits";

const TEN_SECONDS_AT_24_FPS = 240 / 24;

describe("estimateTopazUpscalerRenderCredits", () => {
  it.each([
    { sourceWidth: 640, sourceHeight: 360, expectedCredits: 204 },
    { sourceWidth: 960, sourceHeight: 540, expectedCredits: 408 },
    { sourceWidth: 854, sourceHeight: 480, expectedCredits: 408 },
    { sourceWidth: 1280, sourceHeight: 720, expectedCredits: 1224 }
  ])(
    "matches the backend for 10 s of $sourceWidth x $sourceHeight at x2",
    ({ sourceWidth, sourceHeight, expectedCredits }) => {
      expect(
        estimateTopazUpscalerRenderCredits({
          sourceWidth,
          sourceHeight,
          upscaleFactor: 2,
          billedSeconds: TEN_SECONDS_AT_24_FPS,
          sourceFps: 24
        })
      ).toBe(expectedCredits);
    }
  );

  it("prices a portrait source on its short edge", () => {
    expect(
      estimateTopazUpscalerRenderCredits({
        sourceWidth: 360,
        sourceHeight: 640,
        upscaleFactor: 2,
        billedSeconds: TEN_SECONDS_AT_24_FPS,
        sourceFps: 24
      })
    ).toBe(204);
  });

  it.each([
    { sourceWidth: 0, sourceHeight: 720, billedSeconds: 10 },
    { sourceWidth: 1280, sourceHeight: Number.NaN, billedSeconds: 10 },
    { sourceWidth: 1280, sourceHeight: 720, billedSeconds: 0 }
  ])(
    "returns 0 when the source size or duration is unknown ($sourceWidth x $sourceHeight, $billedSeconds s)",
    ({ sourceWidth, sourceHeight, billedSeconds }) => {
      expect(
        estimateTopazUpscalerRenderCredits({
          sourceWidth,
          sourceHeight,
          upscaleFactor: 2,
          billedSeconds,
          sourceFps: 24
        })
      ).toBe(0);
    }
  );

  it.each([
    {
      sourceWidth: 640,
      sourceHeight: 360,
      sourceFps: 30,
      expectedCredits: 204
    },
    {
      sourceWidth: 640,
      sourceHeight: 360,
      sourceFps: 50,
      expectedCredits: 340
    },
    {
      sourceWidth: 640,
      sourceHeight: 360,
      sourceFps: 60,
      expectedCredits: 408
    },
    {
      sourceWidth: 960,
      sourceHeight: 540,
      sourceFps: 60,
      expectedCredits: 816
    },
    {
      sourceWidth: 1280,
      sourceHeight: 720,
      sourceFps: 60,
      expectedCredits: 2448
    }
  ])(
    "charges a source above 30 fps for its extra frames ($sourceWidth x $sourceHeight at $sourceFps fps)",
    ({ sourceWidth, sourceHeight, sourceFps, expectedCredits }) => {
      expect(
        estimateTopazUpscalerRenderCredits({
          sourceWidth,
          sourceHeight,
          upscaleFactor: 2,
          billedSeconds: 10,
          sourceFps
        })
      ).toBe(expectedCredits);
    }
  );

  it("returns 0 while the source fps is unknown", () => {
    expect(
      estimateTopazUpscalerRenderCredits({
        sourceWidth: 1280,
        sourceHeight: 720,
        upscaleFactor: 2,
        billedSeconds: 10,
        sourceFps: 0
      })
    ).toBe(0);
  });
});
