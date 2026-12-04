import { describe, expect, it } from "vitest";

import { measureSoundtrackOnCutTimeline } from "./measureSoundtrackOnCutTimeline";

describe("measureSoundtrackOnCutTimeline", () => {
  it("fills the cut when the soundtrack is exactly as long", () => {
    expect(
      measureSoundtrackOnCutTimeline({
        cutTotalDurationFrames: 240,
        soundtrackDurationFrames: 240
      })
    ).toEqual({
      soundtrackWithinCutWidthPercent: 100,
      cutWithoutSoundtrackFrames: 0
    });
  });

  it("cuts a longer soundtrack off at the end of the cut", () => {
    expect(
      measureSoundtrackOnCutTimeline({
        cutTotalDurationFrames: 300,
        soundtrackDurationFrames: 400
      })
    ).toEqual({
      soundtrackWithinCutWidthPercent: 100,
      cutWithoutSoundtrackFrames: 0
    });
  });

  it("measures the end of the cut a shorter soundtrack leaves without music", () => {
    expect(
      measureSoundtrackOnCutTimeline({
        cutTotalDurationFrames: 400,
        soundtrackDurationFrames: 300
      })
    ).toEqual({
      soundtrackWithinCutWidthPercent: 75,
      cutWithoutSoundtrackFrames: 100
    });
  });

  it("has nothing to draw when every Shot is hidden", () => {
    expect(
      measureSoundtrackOnCutTimeline({
        cutTotalDurationFrames: 0,
        soundtrackDurationFrames: 240
      })
    ).toEqual({
      soundtrackWithinCutWidthPercent: 0,
      cutWithoutSoundtrackFrames: 0
    });
  });
});
