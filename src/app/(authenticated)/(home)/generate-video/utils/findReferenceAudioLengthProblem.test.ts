import { describe, expect, it } from "vitest";

import { findReferenceAudioLengthProblem } from "./findReferenceAudioLengthProblem";

const MINIMAX_LIMITS = {
  maxReferenceAudioClipCount: 3,
  maxReferenceAudioTotalSeconds: 15,
  isLongerReferenceAudioTrimmedToFit: false
};
const SEEDANCE_LIMITS = {
  maxReferenceAudioClipCount: 10,
  maxReferenceAudioTotalSeconds: 30,
  isLongerReferenceAudioTrimmedToFit: true
};

describe("findReferenceAudioLengthProblem", () => {
  it("accepts clips within the total", () => {
    expect(
      findReferenceAudioLengthProblem({
        readyClipDurationsSeconds: [10, 5],
        limits: MINIMAX_LIMITS
      })
    ).toBeNull();
  });

  it("blocks Minimax H3 Max past 15 s", () => {
    expect(
      findReferenceAudioLengthProblem({
        readyClipDurationsSeconds: [10, 6],
        limits: MINIMAX_LIMITS
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_audio.total_too_long",
      translationValues: { totalSeconds: 16, maxTotalSeconds: 15 },
      isGenerateBlocked: true
    });
  });

  it("warns, without blocking, that Seedance trims clips past 30 s", () => {
    expect(
      findReferenceAudioLengthProblem({
        readyClipDurationsSeconds: [20, 20],
        limits: SEEDANCE_LIMITS
      })
    ).toEqual({
      translationKey:
        "generate_video_page.reference_audio.total_will_be_trimmed",
      translationValues: { totalSeconds: 40, maxTotalSeconds: 30 },
      isGenerateBlocked: false
    });
  });

  it("blocks MiniMax H3 Max at 15.04 s, though it displays as 15 s", () => {
    expect(
      findReferenceAudioLengthProblem({
        readyClipDurationsSeconds: [10.02, 5.02],
        limits: MINIMAX_LIMITS
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_audio.total_too_long",
      translationValues: { totalSeconds: 15, maxTotalSeconds: 15 },
      isGenerateBlocked: true
    });
  });
});
