import { Short, ShortPipelineStatus } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { resolveShortStepPrompt } from "./resolveShortStepPrompt";

const buildShort = ({
  status,
  finalUrl = null
}: {
  status: ShortPipelineStatus;
  finalUrl?: string | null;
}): Short => ({
  project_id: "short-1",
  name: "A lighthouse keeper",
  prompt: "A lighthouse keeper finds a bottle",
  source: "idea",
  script: null,
  target_duration_s: null,
  warnings: [],
  pipeline: { plan_id: "plan-1", stage: null, status, error: null },
  cast: [],
  scenes: [],
  approval: null,
  final:
    finalUrl === null ? null : { asset_id: "a", url: finalUrl, stale: false },
  reference_images: []
});

describe("resolveShortStepPrompt", () => {
  it("asks to generate when the scene render waits for approval", () => {
    expect(
      resolveShortStepPrompt(buildShort({ status: "awaiting_approval" }))
    ).toBe("approveSceneRender");
  });

  it("offers the download once the video is exported", () => {
    expect(
      resolveShortStepPrompt(
        buildShort({ status: "done", finalUrl: "https://video.mp4" })
      )
    ).toBe("videoReady");
  });

  it("says a run failed or paused", () => {
    expect(resolveShortStepPrompt(buildShort({ status: "failed" }))).toBe(
      "runFailed"
    );
    expect(resolveShortStepPrompt(buildShort({ status: "paused" }))).toBe(
      "runPaused"
    );
  });

  it("asks nothing while a run goes or before any video", () => {
    expect(resolveShortStepPrompt(buildShort({ status: "running" }))).toBe(
      undefined
    );
    expect(resolveShortStepPrompt(buildShort({ status: "done" }))).toBe(
      undefined
    );
    expect(resolveShortStepPrompt(undefined)).toBe(undefined);
  });
});
