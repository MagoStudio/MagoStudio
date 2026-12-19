import { ShotState } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import {
  getShotDurationBounds,
  HAPPY_WAN_SHOT_RENDER_ENGINE
} from "../constants";

import { isShotDurationOutOfBounds } from "./isShotDurationOutOfBounds";

describe("HappyWan Shot duration", () => {
  it("uses HappyWan's 2-45 second range", () => {
    expect(getShotDurationBounds(HAPPY_WAN_SHOT_RENDER_ENGINE)).toEqual({
      minSeconds: 2,
      maxSeconds: 45
    });
  });

  it.each([2, 4, 20, 45])("accepts a %s second Shot", (durationSeconds) => {
    expect(
      isShotDurationOutOfBounds(
        { duration_s: durationSeconds } as ShotState,
        120,
        HAPPY_WAN_SHOT_RENDER_ENGINE
      )
    ).toBe(false);
  });

  it.each([1.4, 45.6])("flags a %s second Shot", (durationSeconds) => {
    expect(
      isShotDurationOutOfBounds(
        { duration_s: durationSeconds } as ShotState,
        120,
        HAPPY_WAN_SHOT_RENDER_ENGINE
      )
    ).toBe(true);
  });
});
