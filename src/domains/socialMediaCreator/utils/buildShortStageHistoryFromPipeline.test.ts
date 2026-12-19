import { ShortPipeline } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { buildShortStageHistoryFromPipeline } from "./buildShortStageHistoryFromPipeline";

const listActivities = (shortPipeline: ShortPipeline) =>
  buildShortStageHistoryFromPipeline({
    shortPipeline,
    afterDisplayedMessageCount: 2
  }).entries.map(({ activity }) => activity);

const pipeline = (overrides: Partial<ShortPipeline>): ShortPipeline => ({
  plan_id: "plan-1",
  stage: null,
  status: "idle",
  error: null,
  ...overrides
});

describe("buildShortStageHistoryFromPipeline", () => {
  it("lists the stages that finished before the current one", () => {
    expect(
      listActivities(pipeline({ stage: "scenes", status: "running" }))
    ).toEqual(["writingScript", "castingScript", "creatingAssets"]);
  });

  it("lists every stage once, after a finished run", () => {
    expect(
      listActivities(pipeline({ stage: "export", status: "done" }))
    ).toEqual([
      "writingScript",
      "castingScript",
      "creatingAssets",
      "generatingVideo",
      "combiningScenes"
    ]);
  });

  it("lists every stage before the upscale while the video is upscaling", () => {
    expect(
      listActivities(pipeline({ stage: "upscale", status: "running" }))
    ).toEqual([
      "writingScript",
      "castingScript",
      "creatingAssets",
      "generatingVideo",
      "combiningScenes"
    ]);
  });

  it("lists the upscale too, once the upscale run finished", () => {
    expect(
      listActivities(pipeline({ stage: "upscale", status: "done" }))
    ).toEqual([
      "writingScript",
      "castingScript",
      "creatingAssets",
      "generatingVideo",
      "combiningScenes",
      "upscalingVideo"
    ]);
  });

  it("lists nothing while the script is still being written", () => {
    expect(
      listActivities(pipeline({ stage: "script", status: "running" }))
    ).toEqual([]);
  });

  it("places the stages after the idea, with no known timing", () => {
    const [firstEntry] = buildShortStageHistoryFromPipeline({
      shortPipeline: pipeline({ stage: "cast", status: "running" }),
      afterDisplayedMessageCount: 2
    }).entries;

    expect(firstEntry).toEqual({
      activity: "writingScript",
      afterDisplayedMessageCount: 2,
      activityStartedAt: 0,
      activityFinishedAt: null
    });
  });

  it("lists the story once a manual short stops after it, and nothing while it is written", () => {
    expect(
      listActivities(pipeline({ stage: "story", status: "awaiting_go_ahead" }))
    ).toEqual(["writingStory"]);
    expect(
      listActivities(pipeline({ stage: "story", status: "running" }))
    ).toEqual([]);
  });

  it("counts the script as finished once a manual short stops after it", () => {
    expect(
      listActivities(pipeline({ stage: "script", status: "awaiting_go_ahead" }))
    ).toEqual(["writingScript"]);
  });

  it("keeps the story in the history of a manual short once it is past it", () => {
    expect(
      buildShortStageHistoryFromPipeline({
        shortPipeline: pipeline({ stage: "cast", status: "running" }),
        afterDisplayedMessageCount: 2,
        hasStory: true
      }).entries.map(({ activity }) => activity)
    ).toEqual(["writingStory", "writingScript"]);
  });
});
