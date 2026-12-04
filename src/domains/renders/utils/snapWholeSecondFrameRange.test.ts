import { describe, expect, it } from "vitest";

import { snapWholeSecondFrameRange } from "./snapWholeSecondFrameRange";

describe("snapWholeSecondFrameRange", () => {
  it.each([4, 10])(
    "selects all %i seconds of measured footage at 29.97 timeline FPS",
    (seconds) => {
      const bounds = {
        firstFrame: 30,
        endFrameExclusive: 30 + seconds * 29.97
      };
      expect(
        snapWholeSecondFrameRange([30, 600], bounds, 29.97, 4, 30)
      ).toEqual([30, 30 + Math.ceil(seconds * 29.97) - 1]);
    }
  );

  it("keeps a clip just below four seconds too short to submit", () => {
    const bounds = { firstFrame: 30, endFrameExclusive: 30 + 3.99 * 29.97 };
    expect(snapWholeSecondFrameRange([30, 150], bounds, 29.97, 4, 30)).toEqual([
      30, 148
    ]);
  });

  it.each(["start", "move"] as const)(
    "keeps the full duration inside the physical end on a %s edit",
    (edit) => {
      const bounds = { firstFrame: 0, endFrameExclusive: 120.2 };
      expect(
        snapWholeSecondFrameRange([1, 120], bounds, 29.97, 4, 30, edit)
      ).toEqual([0, 119]);
    }
  );

  it.each([
    [
      [30, 329],
      [90, 389]
    ],
    [
      [120, 419],
      [120, 419]
    ],
    [
      [210, 509],
      [150, 449]
    ]
  ] as const)(
    "preserves a moved ten-second selection within an offset Input Track",
    (attempted, expected) => {
      expect(
        snapWholeSecondFrameRange(
          [...attempted],
          { firstFrame: 90, endFrameExclusive: 450 },
          30,
          4,
          30,
          "move"
        )
      ).toEqual(expected);
    }
  );
  it("fits 13 whole seconds into a 13.9 second source at 30 fps", () => {
    expect(
      snapWholeSecondFrameRange(
        [0, 416],
        { firstFrame: 0, endFrameExclusive: 417 },
        30,
        4,
        30
      )
    ).toEqual([0, 389]);
  });

  it("keeps an exact 14 seconds including its last frame", () => {
    expect(
      snapWholeSecondFrameRange(
        [0, 419],
        { firstFrame: 0, endFrameExclusive: 420 },
        30,
        4,
        30
      )
    ).toEqual([0, 419]);
  });

  it("rounds up when the extra frames fit after the fixed start", () => {
    expect(
      snapWholeSecondFrameRange(
        [19, 435],
        { firstFrame: 10, endFrameExclusive: 501 },
        30,
        4,
        30
      )
    ).toEqual([19, 438]);
  });

  it("holds the end when dragging the start against the input track offset", () => {
    expect(
      snapWholeSecondFrameRange(
        [10, 426],
        { firstFrame: 10, endFrameExclusive: 427 },
        30,
        4,
        30,
        "start"
      )
    ).toEqual([37, 426]);
  });

  it("uses enough frames for each second at fractional FPS", () => {
    expect(
      snapWholeSecondFrameRange(
        [0, 415],
        { firstFrame: 0, endFrameExclusive: 416 },
        29.97,
        4,
        30
      )
    ).toEqual([0, 389]);
    expect(
      snapWholeSecondFrameRange(
        [0, 418],
        { firstFrame: 0, endFrameExclusive: 419 },
        29.97,
        4,
        30
      )
    ).toEqual([0, 389]);
    expect(
      snapWholeSecondFrameRange(
        [0, 419],
        { firstFrame: 0, endFrameExclusive: 420 },
        29.97,
        4,
        30
      )
    ).toEqual([0, 419]);
  });

  it("keeps too-short footage below the minimum so Generate stays disabled", () => {
    expect(
      snapWholeSecondFrameRange(
        [0, 119],
        { firstFrame: 0, endFrameExclusive: 119 },
        30,
        4,
        30
      )
    ).toEqual([0, 118]);
  });
});
