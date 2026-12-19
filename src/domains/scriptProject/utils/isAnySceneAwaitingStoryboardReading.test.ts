import { describe, expect, it } from "vitest";

import { isAnySceneAwaitingStoryboardReading } from "./isAnySceneAwaitingStoryboardReading";

describe("isAnySceneAwaitingStoryboardReading", () => {
  it("is true when a scene's own storyboard is being read", () => {
    expect(
      isAnySceneAwaitingStoryboardReading({
        skipped: [
          { sequence_id: 1, reason: "storyboard staging still being read" }
        ]
      })
    ).toBe(true);
  });

  it("is true when a previous scene's storyboard is being read", () => {
    expect(
      isAnySceneAwaitingStoryboardReading({
        skipped: [
          {
            sequence_id: 2,
            reason: "previous shot's storyboard staging still being read"
          }
        ]
      })
    ).toBe(true);
  });

  it("is false for other skip reasons", () => {
    expect(
      isAnySceneAwaitingStoryboardReading({
        skipped: [
          { sequence_id: 1, reason: "already rendered with these inputs" },
          { sequence_id: 2, reason: "render already in progress" }
        ]
      })
    ).toBe(false);
  });

  it("is false before the dry run answers", () => {
    expect(isAnySceneAwaitingStoryboardReading(undefined)).toBe(false);
  });
});
