import { describe, expect, it } from "vitest";

import { convertSoundtrackGainDbToPlaybackVolume } from "./convertSoundtrackGainDbToPlaybackVolume";

describe("convertSoundtrackGainDbToPlaybackVolume", () => {
  it("plays 0 dB at full volume", () => {
    expect(convertSoundtrackGainDbToPlaybackVolume(0)).toBe(1);
  });

  it("turns decibels into the browser's linear volume", () => {
    expect(convertSoundtrackGainDbToPlaybackVolume(-20)).toBeCloseTo(0.1);
    expect(convertSoundtrackGainDbToPlaybackVolume(-14)).toBeCloseTo(0.2, 1);
  });

  it("never asks the browser for more than full volume", () => {
    expect(convertSoundtrackGainDbToPlaybackVolume(6)).toBe(1);
  });
});
