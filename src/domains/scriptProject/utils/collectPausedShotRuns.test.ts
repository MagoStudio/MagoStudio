import { BulkRendersRun, BulkRendersRunStep } from "@schemas/bulkRendersRun";
import { describe, expect, it } from "vitest";

import { collectPausedShotRuns } from "./collectPausedShotRuns";

const step = (
  timelineId: string | null,
  status: string,
  toolName = "submit_shot_video"
): BulkRendersRunStep =>
  ({
    id: `step-${timelineId}-${status}-${toolName}`,
    plan_id: "plan-1",
    timeline_id: timelineId,
    step_order: 0,
    tool_name: toolName,
    status,
    result: null,
    error: null,
    retry_count: null,
    started_at: null,
    finished_at: null
  }) as unknown as BulkRendersRunStep;

const insufficientBalance = { message: "Insufficient balance" };

const run = (status: string, error: unknown): BulkRendersRun =>
  ({ id: "plan-1", status, error }) as unknown as BulkRendersRun;

describe("collectPausedShotRuns", () => {
  it("maps every Shot with work left in a paused run to that run", () => {
    const pausedShotRuns = collectPausedShotRuns([
      {
        run: run("PAUSED", insufficientBalance),
        steps: [
          step("shot-2", "COMPLETED", "create_render_layer"),
          step("shot-2", "PENDING"),
          step("shot-3", "COMPLETED", "create_render_layer"),
          step("shot-3", "PENDING")
        ]
      }
    ]);

    const expectedRun = {
      pausedRun: run("PAUSED", insufficientBalance),
      isRunPausedForInsufficientBalance: true,
      pausedShotCountInRun: 2
    };
    expect(pausedShotRuns).toEqual(
      new Map([
        ["shot-2", expectedRun],
        ["shot-3", expectedRun]
      ])
    );
  });

  it("leaves out Shots the run already finished or failed", () => {
    const pausedShotRuns = collectPausedShotRuns([
      {
        run: run("PAUSED", null),
        steps: [
          step("done", "COMPLETED"),
          step("failed", "FAILED"),
          step("failed", "PENDING"),
          step("waiting", "PENDING")
        ]
      }
    ]);

    expect([...pausedShotRuns.keys()]).toEqual(["waiting"]);
    expect(pausedShotRuns.get("waiting")).toEqual({
      pausedRun: run("PAUSED", null),
      isRunPausedForInsufficientBalance: false,
      pausedShotCountInRun: 1
    });
  });

  it("ignores a run that is no longer paused", () => {
    expect(
      collectPausedShotRuns([
        {
          run: run("RUNNING", null),
          steps: [step("shot-1", "PENDING")]
        }
      ]).size
    ).toBe(0);
  });

  it("is empty while the paused run's steps have not loaded", () => {
    expect(
      collectPausedShotRuns([
        {
          run: run("PAUSED", insufficientBalance),
          steps: []
        }
      ]).size
    ).toBe(0);
  });
});
