import { describe, expect, it } from "vitest";

import { estimateHappyWanRenderCredits } from "./estimateHappyWanRenderCredits";

const HAPPY_WAN_DISCOUNT_CUTOFF_MS = Date.UTC(2026, 11, 14);
const NOW_AFTER_DISCOUNT_CUTOFF = Date.UTC(2026, 11, 20);
const NOW_BEFORE_DISCOUNT_CUTOFF = Date.UTC(2026, 11, 9);

describe("estimateHappyWanRenderCredits", () => {
  it.each([
    { isPrime: false, shortEdgePx: 720, expectedCredits: 600 },
    { isPrime: true, shortEdgePx: 720, expectedCredits: 840 },
    { isPrime: false, shortEdgePx: 480, expectedCredits: 300 },
    { isPrime: true, shortEdgePx: 480, expectedCredits: 408 },
    { isPrime: false, shortEdgePx: 1080, expectedCredits: 1200 },
    { isPrime: true, shortEdgePx: 1080, expectedCredits: 1680 }
  ])(
    "prices a 5 s prompt-only render at $shortEdgePx px, Prime $isPrime, at $expectedCredits after the discount",
    ({ isPrime, shortEdgePx, expectedCredits }) => {
      expect(
        estimateHappyWanRenderCredits({
          isPrime,
          shortEdgePx,
          billedSeconds: 5,
          referenceVideoSeconds: 0,
          now: NOW_AFTER_DISCOUNT_CUTOFF
        })
      ).toBe(expectedCredits);
    }
  );

  it.each([
    { isPrime: false, shortEdgePx: 480, expectedCredits: 150 },
    { isPrime: true, shortEdgePx: 480, expectedCredits: 204 },
    { isPrime: false, shortEdgePx: 720, expectedCredits: 300 },
    { isPrime: true, shortEdgePx: 720, expectedCredits: 420 },
    { isPrime: false, shortEdgePx: 1080, expectedCredits: 600 },
    { isPrime: true, shortEdgePx: 1080, expectedCredits: 840 }
  ])(
    "halves a 5 s prompt-only render at $shortEdgePx px, Prime $isPrime, to $expectedCredits during the discount",
    ({ isPrime, shortEdgePx, expectedCredits }) => {
      expect(
        estimateHappyWanRenderCredits({
          isPrime,
          shortEdgePx,
          billedSeconds: 5,
          referenceVideoSeconds: 0,
          now: NOW_BEFORE_DISCOUNT_CUTOFF
        })
      ).toBe(expectedCredits);
    }
  );

  it("halves a video-to-video render during the discount", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: false,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 5,
        now: NOW_BEFORE_DISCOUNT_CUTOFF
      })
    ).toBe(600);
    expect(
      estimateHappyWanRenderCredits({
        isPrime: true,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 5,
        now: NOW_BEFORE_DISCOUNT_CUTOFF
      })
    ).toBe(672);
  });

  it("still discounts one millisecond before the cutoff", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: false,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 0,
        now: HAPPY_WAN_DISCOUNT_CUTOFF_MS - 1
      })
    ).toBe(300);
  });

  it("returns to list price exactly at the cutoff", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: false,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 0,
        now: HAPPY_WAN_DISCOUNT_CUTOFF_MS
      })
    ).toBe(600);
    expect(
      estimateHappyWanRenderCredits({
        isPrime: true,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 0,
        now: HAPPY_WAN_DISCOUNT_CUTOFF_MS
      })
    ).toBe(840);
  });

  it("counts reference video seconds at the reference rate", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: false,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 15,
        now: NOW_AFTER_DISCOUNT_CUTOFF
      })
    ).toBe(2400);
    expect(
      estimateHappyWanRenderCredits({
        isPrime: true,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 15,
        now: NOW_AFTER_DISCOUNT_CUTOFF
      })
    ).toBe(2352);
  });

  it("counts a track as reference seconds in a video-to-video render", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: false,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 5,
        now: NOW_AFTER_DISCOUNT_CUTOFF
      })
    ).toBe(1200);
    expect(
      estimateHappyWanRenderCredits({
        isPrime: true,
        shortEdgePx: 720,
        billedSeconds: 5,
        referenceVideoSeconds: 5,
        now: NOW_AFTER_DISCOUNT_CUTOFF
      })
    ).toBe(1344);
  });

  it("snaps a canvas short edge to the nearest resolution tier", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: false,
        shortEdgePx: 704,
        billedSeconds: 5,
        referenceVideoSeconds: 0,
        now: NOW_AFTER_DISCOUNT_CUTOFF
      })
    ).toBe(600);
  });

  it("is free for an empty render", () => {
    expect(
      estimateHappyWanRenderCredits({
        isPrime: true,
        shortEdgePx: 720,
        billedSeconds: 0,
        referenceVideoSeconds: 0,
        now: NOW_BEFORE_DISCOUNT_CUTOFF
      })
    ).toBe(0);
  });
});
