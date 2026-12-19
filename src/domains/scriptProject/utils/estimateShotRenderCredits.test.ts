import { VideoEngine } from "@models/video/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { estimateShotRenderCredits } from "./estimateShotRenderCredits";

const OUTPUT_SIZE_768P: [number, number] = [1368, 768];
const OUTPUT_SIZE_1080P: [number, number] = [1920, 1080];
const FIVE_SECOND_SHOT_FRAMES = 124;
const FIVE_SECOND_TRACK_FRAMES_AT_24_FPS = 120;
const FIVE_AND_A_HALF_SECOND_SHOT_FRAMES = 132;
const SIX_SECOND_DEFAULT_SHOT_FRAMES = 158;
const TEN_SECOND_SHOT_FRAMES = 240;
const FIFTEEN_SECOND_SHOT_FRAMES = 360;
const SQUARE_IMAGE: [number, number] = [1024, 1024];
const WIDE_IMAGE: [number, number] = [1920, 1080];

const squareImages = (count: number) =>
  Array.from({ length: count }, () => SQUARE_IMAGE);
const wideImages = (count: number) =>
  Array.from({ length: count }, () => WIDE_IMAGE);

const priceMinimaxH3Max = ({
  outputSize = OUTPUT_SIZE_768P,
  shotFrames = FIVE_SECOND_SHOT_FRAMES,
  referenceImageSizes = [],
  sourceVideoFrames = 0
}: {
  outputSize?: [number, number];
  shotFrames?: number;
  referenceImageSizes?: ([number, number] | null)[];
  sourceVideoFrames?: number;
}) =>
  estimateShotRenderCredits({
    shotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    outputSize,
    shotFrames,
    referenceImageSizes,
    sourceVideoFrames
  });

describe("estimateShotRenderCredits", () => {
  it.each([
    [OUTPUT_SIZE_768P, 5 * 566],
    [OUTPUT_SIZE_1080P, 5 * 1274]
  ])("prices Seedance 2.5 at its canvas tier", (outputSize, expected) => {
    expect(
      estimateShotRenderCredits({
        shotEngine: VideoEngine.seedance_2_5,
        outputSize: outputSize as [number, number],
        shotFrames: FIVE_SECOND_SHOT_FRAMES,
        referenceImageSizes: squareImages(9)
      })
    ).toBe(expected);
  });

  it("keeps fal Seedance 2.5 at 5660 credits for 10 s at 720p", () => {
    expect(
      estimateShotRenderCredits({
        shotEngine: VideoEngine.seedance_2_5,
        outputSize: [1280, 720],
        shotFrames: TEN_SECOND_SHOT_FRAMES,
        referenceImageSizes: []
      })
    ).toBe(5660);
  });

  describe.each<ShotRenderEngine>([
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
  ])("on %s", (shotEngine) => {
    it.each([
      [[854, 480], TEN_SECOND_SHOT_FRAMES, 1246],
      [[1280, 720], TEN_SECOND_SHOT_FRAMES, 2785],
      [OUTPUT_SIZE_768P, TEN_SECOND_SHOT_FRAMES, 2785],
      [OUTPUT_SIZE_1080P, TEN_SECOND_SHOT_FRAMES, 6837],
      [[1280, 720], 192, 2231]
    ])(
      "prices a %s canvas over %s frames at the Runmux rate",
      (outputSize, shotFrames, credits) => {
        expect(
          estimateShotRenderCredits({
            shotEngine,
            outputSize: outputSize as [number, number],
            shotFrames,
            referenceImageSizes: squareImages(9)
          })
        ).toBe(credits);
      }
    );

    it.each([
      [134, 1676],
      [130, 1399]
    ])(
      "rounds %s frames half to even before pricing",
      (shotFrames, credits) => {
        expect(
          estimateShotRenderCredits({
            shotEngine,
            outputSize: [1280, 720],
            shotFrames,
            referenceImageSizes: []
          })
        ).toBe(credits);
      }
    );

    it("costs nothing without a canvas or frames", () => {
      expect(
        estimateShotRenderCredits({
          shotEngine,
          outputSize: [0, 0],
          shotFrames: TEN_SECOND_SHOT_FRAMES,
          referenceImageSizes: []
        })
      ).toBe(0);
    });
  });

  describe.each<ShotRenderEngine>([
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
  ])("on %s", (shotEngine) => {
    it.each([
      [[854, 480], 815],
      [[1280, 720], 1822],
      [OUTPUT_SIZE_768P, 1822],
      [OUTPUT_SIZE_1080P, 1822]
    ])(
      "prices a %s canvas over 10 s at the Flash rate, capped at 720p",
      (outputSize, credits) => {
        expect(
          estimateShotRenderCredits({
            shotEngine,
            outputSize: outputSize as [number, number],
            shotFrames: TEN_SECOND_SHOT_FRAMES,
            referenceImageSizes: squareImages(9)
          })
        ).toBe(credits);
      }
    );
  });

  it("prices a 5 s 768p Shot on v9.1.0 (Slow)", () => {
    expect(
      estimateShotRenderCredits({
        shotEngine: VideoEngine.minimax_reference,
        outputSize: OUTPUT_SIZE_768P,
        shotFrames: FIVE_SECOND_SHOT_FRAMES,
        referenceImageSizes: []
      })
    ).toBe(405);
  });

  it.each([
    {
      render: "5 s 768P, 1 image",
      shotFrames: FIVE_SECOND_SHOT_FRAMES,
      outputSize: OUTPUT_SIZE_768P,
      referenceImageSizes: squareImages(1),
      expectedCredits: 816
    },
    {
      render: "15 s 1080P, 1 image",
      shotFrames: FIFTEEN_SECOND_SHOT_FRAMES,
      outputSize: OUTPUT_SIZE_1080P,
      referenceImageSizes: squareImages(1),
      expectedCredits: 4895
    },
    {
      render: "10 s 768P, 9 square images",
      shotFrames: TEN_SECOND_SHOT_FRAMES,
      outputSize: OUTPUT_SIZE_768P,
      referenceImageSizes: squareImages(9),
      expectedCredits: 1841
    },
    {
      render: "10 s 768P, 9 images 16:9",
      shotFrames: TEN_SECOND_SHOT_FRAMES,
      outputSize: OUTPUT_SIZE_768P,
      referenceImageSizes: wideImages(9),
      expectedCredits: 2134
    }
  ])(
    "matches the backend's H3 Max price for $render",
    ({ expectedCredits, ...render }) => {
      expect(priceMinimaxH3Max(render)).toBe(expectedCredits);
    }
  );

  it("charges nothing extra for the first 4,096 reference tokens", () => {
    expect(priceMinimaxH3Max({ referenceImageSizes: [] })).toBe(816);
    expect(priceMinimaxH3Max({ referenceImageSizes: squareImages(4) })).toBe(
      816
    );
  });

  it("charges for reference tokens beyond the allowance", () => {
    expect(priceMinimaxH3Max({ referenceImageSizes: squareImages(5) })).toBe(
      858
    );
  });

  it("adds the timeline track's reference tokens to H3 Max's price", () => {
    expect(
      priceMinimaxH3Max({
        referenceImageSizes: squareImages(2),
        sourceVideoFrames: FIVE_SECOND_TRACK_FRAMES_AT_24_FPS
      })
    ).toBe(2048);
  });

  it("prices an image of unknown size as square", () => {
    expect(
      priceMinimaxH3Max({ referenceImageSizes: [null, null, null, null, null] })
    ).toBe(858);
  });

  it("rounds H3 Max's length to whole seconds at the project's 6 s default", () => {
    expect(
      priceMinimaxH3Max({ shotFrames: SIX_SECOND_DEFAULT_SHOT_FRAMES })
    ).toBe(1142);
  });

  it("rounds an H3 Max half-second tie to the even second", () => {
    expect(
      priceMinimaxH3Max({ shotFrames: FIVE_AND_A_HALF_SECOND_SHOT_FRAMES })
    ).toBe(979);
  });

  it("prices a 5 s 1080p Shot on Slow", () => {
    expect(
      estimateShotRenderCredits({
        shotEngine: VideoEngine.minimax_reference,
        outputSize: OUTPUT_SIZE_1080P,
        shotFrames: FIVE_SECOND_SHOT_FRAMES,
        referenceImageSizes: []
      })
    ).toBe(814);
  });

  it("prices a 5 s 1080p Shot on H3 Max", () => {
    expect(priceMinimaxH3Max({ outputSize: OUTPUT_SIZE_1080P })).toBe(1632);
  });

  it.each([
    { longEdgePx: 2000, shotFrames: 56, expectedCredits: 424 },
    { longEdgePx: 1280, shotFrames: 124, expectedCredits: 355 },
    { longEdgePx: 2000, shotFrames: 124, expectedCredits: 887 }
  ])(
    "applies the 30% Mago-cloud discount on Slow: $longEdgePx px × $shotFrames frames → $expectedCredits",
    ({ longEdgePx, shotFrames, expectedCredits }) => {
      expect(
        estimateShotRenderCredits({
          shotEngine: VideoEngine.minimax_reference,
          outputSize: [longEdgePx, longEdgePx],
          shotFrames,
          referenceImageSizes: []
        })
      ).toBe(expectedCredits);
    }
  );

  it("returns nothing to show when a dimension or the frame count is missing", () => {
    expect(
      estimateShotRenderCredits({
        shotEngine: VideoEngine.minimax_reference,
        outputSize: [0, 0],
        shotFrames: FIVE_SECOND_SHOT_FRAMES,
        referenceImageSizes: []
      })
    ).toBe(0);
    expect(priceMinimaxH3Max({ shotFrames: 0 })).toBe(0);
  });
});

describe("estimateShotRenderCredits on HappyWan after the discount ends", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 20));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    {
      isHappyWanPrimeSelected: false,
      outputSize: [1280, 720],
      expectedCredits: 600
    },
    {
      isHappyWanPrimeSelected: true,
      outputSize: [1280, 720],
      expectedCredits: 840
    },
    {
      isHappyWanPrimeSelected: false,
      outputSize: OUTPUT_SIZE_1080P,
      expectedCredits: 1200
    },
    {
      isHappyWanPrimeSelected: true,
      outputSize: OUTPUT_SIZE_1080P,
      expectedCredits: 1680
    }
  ] as const)(
    "prices a 5 s Shot at $outputSize, Prime $isHappyWanPrimeSelected, at $expectedCredits",
    ({ isHappyWanPrimeSelected, outputSize, expectedCredits }) => {
      expect(
        estimateShotRenderCredits({
          shotEngine: HAPPY_WAN_SHOT_RENDER_ENGINE,
          outputSize: [...outputSize],
          shotFrames: FIVE_SECOND_TRACK_FRAMES_AT_24_FPS,
          referenceImageSizes: squareImages(12),
          isHappyWanPrimeSelected
        })
      ).toBe(expectedCredits);
    }
  );
});
