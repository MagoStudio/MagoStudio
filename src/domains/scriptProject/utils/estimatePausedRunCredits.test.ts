import { VideoEngine } from "@models/video/types";
import { BulkRendersRunShotLaunchSpec } from "@schemas/bulkRendersRun";
import { describe, expect, it } from "vitest";

import { estimatePausedRunCredits } from "./estimatePausedRunCredits";
import { estimateShotLaunchSpecCredits } from "./estimateShotLaunchSpecCredits";

const launchSpecOfLength = (
  lastFrame: number
): BulkRendersRunShotLaunchSpec => ({
  settings: {
    engine: VideoEngine.minimax_reference,
    frame_range: [0, lastFrame],
    max_quality_retries: 0
  },
  output_size: [768, 1368],
  references: {}
});

const launchedRunInputData = {
  timeline_ids: ["shot-a", "shot-b", "shot-c"],
  shots: [
    { render_spec: { spec: launchSpecOfLength(48) } },
    { render_spec: { spec: launchSpecOfLength(72) } },
    { render_spec: { spec: launchSpecOfLength(96) } }
  ]
};

describe("estimatePausedRunCredits", () => {
  it("adds up the launch price of each paused Shot, matched by its timeline", () => {
    expect(
      estimatePausedRunCredits({
        pausedShotTimelineIds: ["shot-c", "shot-a"],
        pausedRunInputData: launchedRunInputData,
        sheetGroups: []
      })
    ).toBe(
      (estimateShotLaunchSpecCredits(launchSpecOfLength(96), []) ?? 0) +
        (estimateShotLaunchSpecCredits(launchSpecOfLength(48), []) ?? 0)
    );
  });

  it("cannot price the run before its detail has loaded", () => {
    expect(
      estimatePausedRunCredits({
        pausedShotTimelineIds: ["shot-a"],
        pausedRunInputData: undefined,
        sheetGroups: []
      })
    ).toBeUndefined();
  });

  it("cannot price the run when a paused Shot has no launch spec", () => {
    expect(
      estimatePausedRunCredits({
        pausedShotTimelineIds: ["shot-a", "shot-not-in-run"],
        pausedRunInputData: launchedRunInputData,
        sheetGroups: []
      })
    ).toBeUndefined();
  });
});
