import { describe, expect, it } from "vitest";

import { pickTimedStatusLine } from "./pickTimedStatusLine";

const seconds = (count: number) => count * 1000;

describe("pickTimedStatusLine", () => {
  describe("while the Agent writes the script", () => {
    const pickScriptLine = (elapsedSeconds: number) =>
      pickTimedStatusLine({
        activity: "writingScript",
        activityElapsedMs: seconds(elapsedSeconds)
      });

    it("adjusts the genre, then writes the script until it is done", () => {
      expect(pickScriptLine(0)).toBe("adjustingGenre");
      expect(pickScriptLine(3)).toBe("adjustingGenre");
      expect(pickScriptLine(4)).toBe("writingScript");
      expect(pickScriptLine(20)).toBe("writingScript");
      expect(pickScriptLine(600)).toBe("writingScript");
    });
  });

  describe("while the cast runs", () => {
    const pickCastLine = (elapsedSeconds: number) =>
      pickTimedStatusLine({
        activity: "castingScript",
        activityElapsedMs: seconds(elapsedSeconds)
      });

    it("casts for free, then creates the characters, locations, props and shots", () => {
      expect(pickCastLine(0)).toBe("castingForFree");
      expect(pickCastLine(8)).toBe("creatingCharacters");
      expect(pickCastLine(16)).toBe("creatingLocations");
      expect(pickCastLine(24)).toBe("creatingProps");
      expect(pickCastLine(32)).toBe("creatingShots");
      expect(pickCastLine(600)).toBe("creatingShots");
    });
  });

  describe("while the video generates", () => {
    const pickVideoLine = (elapsedSeconds: number) =>
      pickTimedStatusLine({
        activity: "generatingVideo",
        activityElapsedMs: seconds(elapsedSeconds)
      });

    it("shows each line for 10 seconds", () => {
      expect(pickVideoLine(0)).toBe("fineTuningPrompts");
      expect(pickVideoLine(9)).toBe("fineTuningPrompts");
      expect(pickVideoLine(10)).toBe("checkingConsistency");
      expect(pickVideoLine(20)).toBe("checkingLighting");
      expect(pickVideoLine(30)).toBe("generatingVideo");
      expect(pickVideoLine(40)).toBe("stillGeneratingVideo");
    });

    it("starts over after the last line", () => {
      expect(pickVideoLine(50)).toBe("fineTuningPrompts");
      expect(pickVideoLine(60)).toBe("checkingConsistency");
      expect(pickVideoLine(3620)).toBe("checkingLighting");
    });

    it("starts from the first line when the clock runs behind", () => {
      expect(pickVideoLine(-5)).toBe("fineTuningPrompts");
    });
  });

  it("starts from the first line when the clock runs behind", () => {
    expect(
      pickTimedStatusLine({
        activity: "castingScript",
        activityElapsedMs: -seconds(5)
      })
    ).toBe("castingForFree");
  });

  it("has no timed line for an activity that shows one line", () => {
    expect(
      pickTimedStatusLine({
        activity: "workingOutPrice",
        activityElapsedMs: seconds(30)
      })
    ).toBeUndefined();
  });
});
