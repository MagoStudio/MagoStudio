import type { ShortPipeline } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { buildShortStageProgress } from "./buildShortStageProgress";

const statesOf = (pipeline: ShortPipeline) =>
  buildShortStageProgress(pipeline).map(({ state }) => state);

describe("buildShortStageProgress", () => {
  it("marks the stages before the current one done and the rest upcoming", () => {
    expect(
      statesOf({
        plan_id: "plan1",
        stage: "images",
        status: "running",
        error: null
      })
    ).toEqual(["done", "done", "current", "upcoming", "upcoming"]);
  });

  it("marks the stage that failed", () => {
    expect(
      statesOf({
        plan_id: "plan1",
        stage: "scenes",
        status: "failed",
        error: "Render failed"
      })
    ).toEqual(["done", "done", "done", "failed", "upcoming"]);
  });

  it("marks every stage done once the pipeline is done", () => {
    expect(
      statesOf({
        plan_id: "plan1",
        stage: "export",
        status: "done",
        error: null
      })
    ).toEqual(["done", "done", "done", "done", "done"]);
  });

  it("marks every stage done while the finished video is upscaling", () => {
    expect(
      statesOf({
        plan_id: "plan1",
        stage: "upscale",
        status: "running",
        error: null
      })
    ).toEqual(["done", "done", "done", "done", "done"]);
  });

  it("leaves every stage upcoming before a pipeline exists", () => {
    expect(
      statesOf({ plan_id: null, stage: null, status: "idle", error: null })
    ).toEqual(["upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);
  });
});
