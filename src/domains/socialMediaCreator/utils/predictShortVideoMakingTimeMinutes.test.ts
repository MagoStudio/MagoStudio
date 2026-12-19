import { describe, expect, it } from "vitest";

import {
  DEFAULT_SHORT_VIDEO_MAKING_TIME_MINUTES,
  predictShortVideoMakingTimeMinutes
} from "./predictShortVideoMakingTimeMinutes";

const MINUTE_MS = 60_000;

describe("predictShortVideoMakingTimeMinutes", () => {
  it("predicts the default time when no video was made before", () => {
    expect(
      predictShortVideoMakingTimeMinutes({
        pastVideoMakingTimes: [],
        sceneCount: 4
      })
    ).toBe(DEFAULT_SHORT_VIDEO_MAKING_TIME_MINUTES);
  });

  it("scales the median time per scene to the scene count", () => {
    expect(
      predictShortVideoMakingTimeMinutes({
        pastVideoMakingTimes: [
          { videoMakingTimeMs: 4 * MINUTE_MS, sceneCount: 2 },
          { videoMakingTimeMs: 9 * MINUTE_MS, sceneCount: 3 },
          { videoMakingTimeMs: 40 * MINUTE_MS, sceneCount: 4 }
        ],
        sceneCount: 5
      })
    ).toBe(15);
  });

  it("rounds a part of a minute up", () => {
    expect(
      predictShortVideoMakingTimeMinutes({
        pastVideoMakingTimes: [
          { videoMakingTimeMs: 90_000, sceneCount: 1 },
          { videoMakingTimeMs: 150_000, sceneCount: 1 }
        ],
        sceneCount: 1
      })
    ).toBe(2);
  });

  it("predicts the default time when the short has no scenes yet", () => {
    expect(
      predictShortVideoMakingTimeMinutes({
        pastVideoMakingTimes: [{ videoMakingTimeMs: MINUTE_MS, sceneCount: 1 }],
        sceneCount: 0
      })
    ).toBe(DEFAULT_SHORT_VIDEO_MAKING_TIME_MINUTES);
  });
});
