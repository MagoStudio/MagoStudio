import { describe, expect, it } from "vitest";

import { resolveSceneTimelineIdsAwaitingStoryboardReading } from "./resolveSceneTimelineIdsAwaitingStoryboardReading";

const shots = [
  { timeline_id: "being-read", sequence_id: 1 },
  { timeline_id: "predecessor-being-read", sequence_id: 2 },
  { timeline_id: "already-rendered", sequence_id: 3 },
  { timeline_id: "named-by-sequence", sequence_id: 4 },
  { timeline_id: "unsequenced", sequence_id: null }
];

describe("resolveSceneTimelineIdsAwaitingStoryboardReading", () => {
  it("counts a scene whose own or previous scene's storyboard is being read", () => {
    const awaiting = resolveSceneTimelineIdsAwaitingStoryboardReading(
      {
        skipped: [
          {
            sequence_id: 1,
            timeline_id: "being-read",
            reason: "storyboard staging still being read"
          },
          {
            sequence_id: 2,
            timeline_id: "predecessor-being-read",
            reason: "previous shot's storyboard staging still being read"
          }
        ]
      },
      shots
    );

    expect([...awaiting].sort()).toEqual([
      "being-read",
      "predecessor-being-read"
    ]);
  });

  it("ignores every other skip reason", () => {
    const awaiting = resolveSceneTimelineIdsAwaitingStoryboardReading(
      {
        skipped: [
          {
            sequence_id: 3,
            timeline_id: "already-rendered",
            reason: "already rendered with these inputs"
          },
          {
            sequence_id: 1,
            timeline_id: "being-read",
            reason: "render already in progress"
          },
          {
            sequence_id: 2,
            timeline_id: "predecessor-being-read",
            reason: "dropped"
          }
        ]
      },
      shots
    );

    expect(awaiting.size).toBe(0);
  });

  it("finds the scene by its sequence id when the answer names no timeline", () => {
    const awaiting = resolveSceneTimelineIdsAwaitingStoryboardReading(
      {
        skipped: [
          { sequence_id: 4, reason: "storyboard staging still being read" }
        ]
      },
      shots
    );

    expect([...awaiting]).toEqual(["named-by-sequence"]);
  });

  it("counts nothing before the dry run answers", () => {
    expect(
      resolveSceneTimelineIdsAwaitingStoryboardReading(undefined, shots).size
    ).toBe(0);
  });
});
