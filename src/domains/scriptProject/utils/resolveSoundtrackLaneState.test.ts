import { SoundtrackVersion } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { resolveSoundtrackLaneState } from "./resolveSoundtrackLaneState";

const pinnedSoundtrackVersion: SoundtrackVersion = {
  asset_id: "soundtrack-version-1",
  number: 1,
  prompt: "Warm piano, slow",
  duration_s: 54,
  cut_duration_s: 54,
  status: "ready",
  error: null,
  plan_id: "plan-1",
  created_at: "2026-11-03T14:05:00.000Z",
  url: "https://assets.example.com/soundtrack-1.mp3"
};

const laneWithScenes = {
  isSoundtrackGenerating: false,
  pinnedSoundtrackVersion: null,
  hasReadySoundtrackVersion: false,
  currentCutDurationSeconds: 54,
  visibleShotCount: 2
};

describe("resolveSoundtrackLaneState", () => {
  it("is disabled when the cut has no visible Shot and no soundtrack", () => {
    expect(
      resolveSoundtrackLaneState({
        ...laneWithScenes,
        currentCutDurationSeconds: 0,
        visibleShotCount: 0
      })
    ).toBe("disabled");
  });

  it("is empty when Shots exist and no soundtrack was generated", () => {
    expect(resolveSoundtrackLaneState(laneWithScenes)).toBe("empty");
  });

  it("is music off when ready versions exist but none is pinned", () => {
    expect(
      resolveSoundtrackLaneState({
        ...laneWithScenes,
        hasReadySoundtrackVersion: true
      })
    ).toBe("musicOff");
  });

  it("is generating while a version composes, even over a pinned one", () => {
    expect(
      resolveSoundtrackLaneState({
        ...laneWithScenes,
        isSoundtrackGenerating: true,
        pinnedSoundtrackVersion
      })
    ).toBe("generating");
  });

  it("is ready when the cut keeps the length the pinned version was made for", () => {
    expect(
      resolveSoundtrackLaneState({ ...laneWithScenes, pinnedSoundtrackVersion })
    ).toBe("ready");
  });

  it("is out of date when the cut length changed since the pinned version was requested", () => {
    expect(
      resolveSoundtrackLaneState({
        ...laneWithScenes,
        pinnedSoundtrackVersion,
        currentCutDurationSeconds: 61
      })
    ).toBe("outOfDate");
  });
});
