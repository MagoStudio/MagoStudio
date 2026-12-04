import { describe, expect, it } from "vitest";

import { shouldShowSoundtrackGainApply } from "./shouldShowSoundtrackGainApply";

const mixedFileAt = (gainDb: number) => ({
  url: "https://cdn.example.com/mixed.mp4",
  stale: false,
  gain_db: gainDb
});

describe("shouldShowSoundtrackGainApply", () => {
  it("shows when no mix has been made yet", () => {
    expect(
      shouldShowSoundtrackGainApply({
        chosenGainDb: -14,
        exportWithSoundtrack: null
      })
    ).toBe(true);
  });

  it("shows when the mix is still being made and has no file", () => {
    expect(
      shouldShowSoundtrackGainApply({
        chosenGainDb: -14,
        exportWithSoundtrack: { ...mixedFileAt(-14), url: null }
      })
    ).toBe(true);
  });

  it("hides when the file already has the chosen volume", () => {
    expect(
      shouldShowSoundtrackGainApply({
        chosenGainDb: -14,
        exportWithSoundtrack: mixedFileAt(-14)
      })
    ).toBe(false);
  });

  it("shows when the chosen volume differs from the file's", () => {
    expect(
      shouldShowSoundtrackGainApply({
        chosenGainDb: -8,
        exportWithSoundtrack: mixedFileAt(-14)
      })
    ).toBe(true);
  });
});
