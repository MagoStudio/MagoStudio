import { describe, expect, it } from "vitest";

import { pickShortVideoTimeLeft } from "./pickShortVideoTimeLeft";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const PREDICTED_VIDEO_MAKING_TIME_MINUTES = 10;

describe("pickShortVideoTimeLeft", () => {
  it("gives the whole prediction when the video has just started", () => {
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: 0
      })
    ).toEqual({ timeLeftKind: "minutesLeft", minutesLeft: 10 });
  });

  it("counts down whole minutes as time passes", () => {
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: 4 * MINUTE_MS
      })
    ).toEqual({ timeLeftKind: "minutesLeft", minutesLeft: 6 });
  });

  it("rounds a part-minute left up to the next minute", () => {
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: 4 * MINUTE_MS + 12 * SECOND_MS
      })
    ).toEqual({ timeLeftKind: "minutesLeft", minutesLeft: 6 });
  });

  it("says under a minute when less than a minute is left", () => {
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: 9 * MINUTE_MS + 30 * SECOND_MS
      })
    ).toEqual({ timeLeftKind: "underAMinute" });
  });

  it("says the prediction is passed once the predicted time is up", () => {
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: 10 * MINUTE_MS
      })
    ).toEqual({ timeLeftKind: "overPrediction" });
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: 11 * MINUTE_MS
      })
    ).toEqual({ timeLeftKind: "overPrediction" });
  });

  it("treats a clock that runs backwards as no time passed", () => {
    expect(
      pickShortVideoTimeLeft({
        predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
        videoMakingElapsedMs: -5 * SECOND_MS
      })
    ).toEqual({ timeLeftKind: "minutesLeft", minutesLeft: 10 });
  });
});
