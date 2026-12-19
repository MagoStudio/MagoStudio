import { describe, expect, it } from "vitest";

import { resolveScenePreviewUpToDateTimelineIds } from "./resolveScenePreviewUpToDateTimelineIds";

const shots = [
  { timeline_id: "previewed", sequence_id: 1 },
  { timeline_id: "previewing", sequence_id: 2 },
  { timeline_id: "dropped", sequence_id: 3 },
  { timeline_id: "named-by-sequence", sequence_id: 4 },
  { timeline_id: "unsequenced", sequence_id: null }
];

describe("resolveScenePreviewUpToDateTimelineIds", () => {
  it("counts a scene previewed or being previewed with the same inputs", () => {
    const upToDate = resolveScenePreviewUpToDateTimelineIds(
      {
        skipped: [
          {
            sequence_id: 1,
            timeline_id: "previewed",
            reason: "already rendered with these inputs"
          },
          {
            sequence_id: 2,
            timeline_id: "previewing",
            reason: "render already in progress"
          },
          { sequence_id: 3, timeline_id: "dropped", reason: "dropped" }
        ]
      },
      shots
    );

    expect([...upToDate].sort()).toEqual(["previewed", "previewing"]);
  });

  it("finds the scene by its sequence id when the answer names no timeline", () => {
    const upToDate = resolveScenePreviewUpToDateTimelineIds(
      {
        skipped: [
          { sequence_id: 4, reason: "already rendered with these inputs" }
        ]
      },
      shots
    );

    expect([...upToDate]).toEqual(["named-by-sequence"]);
  });

  it("counts nothing before the Preview dry run answers", () => {
    expect(resolveScenePreviewUpToDateTimelineIds(undefined, shots).size).toBe(
      0
    );
  });
});
