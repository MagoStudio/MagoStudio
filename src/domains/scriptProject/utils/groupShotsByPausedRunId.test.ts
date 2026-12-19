import { BulkRendersRun } from "@schemas/bulkRendersRun";
import { describe, expect, it } from "vitest";

import { PausedShotRun } from "./collectPausedShotRuns";
import { groupShotsByPausedRunId } from "./groupShotsByPausedRunId";

const pausedShotRunOf = (runId: string): PausedShotRun => ({
  pausedRun: { id: runId } as BulkRendersRun,
  isRunPausedForInsufficientBalance: true,
  pausedShotCountInRun: 1
});

describe("groupShotsByPausedRunId", () => {
  it("groups the paused Shots under their run and leaves out the rest", () => {
    const shots = [
      { timeline_id: "a" },
      { timeline_id: "b" },
      { timeline_id: "idle" },
      { timeline_id: "c" }
    ];
    const pausedShotRuns = new Map([
      ["a", pausedShotRunOf("run-1")],
      ["b", pausedShotRunOf("run-2")],
      ["c", pausedShotRunOf("run-1")]
    ]);

    expect(groupShotsByPausedRunId(shots, pausedShotRuns)).toEqual(
      new Map([
        ["run-1", [{ timeline_id: "a" }, { timeline_id: "c" }]],
        ["run-2", [{ timeline_id: "b" }]]
      ])
    );
  });

  it("is empty when nothing is paused", () => {
    expect(
      groupShotsByPausedRunId([{ timeline_id: "a" }], new Map()).size
    ).toBe(0);
  });
});
