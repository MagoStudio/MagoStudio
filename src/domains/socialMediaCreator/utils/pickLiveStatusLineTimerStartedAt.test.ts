import { describe, expect, it } from "vitest";

import { pickLiveStatusLineTimerStartedAt } from "./pickLiveStatusLineTimerStartedAt";
import {
  AgentActivityInHistory,
  ShownAgentActivity
} from "./recordAgentActivityInHistory";

const entryStartedAt = (
  activity: ShownAgentActivity,
  activityStartedAt: number
): AgentActivityInHistory => ({
  activity,
  afterDisplayedMessageCount: 0,
  activityStartedAt,
  activityFinishedAt: null
});

describe("pickLiveStatusLineTimerStartedAt", () => {
  it("counts the script from when its writing started", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [entryStartedAt("writingScript", 1000)],
        isLatestActivityShownLive: true,
        videoMakingStartedAt: null
      })
    ).toBe(1000);
  });

  it("counts the video from when generating started, before any render", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [
          entryStartedAt("creatingAssets", 1000),
          entryStartedAt("generatingVideo", 5000)
        ],
        isLatestActivityShownLive: true,
        videoMakingStartedAt: null
      })
    ).toBe(5000);
  });

  it("keeps counting from when generating started once the renders begin", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [entryStartedAt("generatingVideo", 5000)],
        isLatestActivityShownLive: true,
        videoMakingStartedAt: 65_000
      })
    ).toBe(5000);
  });

  it("keeps counting from when generating started while the scenes are combined", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [
          entryStartedAt("generatingVideo", 5000),
          entryStartedAt("combiningScenes", 300_000)
        ],
        isLatestActivityShownLive: true,
        videoMakingStartedAt: 65_000
      })
    ).toBe(5000);
  });

  it("resumes from the saved render start after a reload", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [entryStartedAt("generatingVideo", 400_000)],
        isLatestActivityShownLive: true,
        videoMakingStartedAt: 65_000
      })
    ).toBe(65_000);
  });

  it("shows no timer while the scenes are prepared for the render approval", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [entryStartedAt("preparingScenes", 5000)],
        isLatestActivityShownLive: true,
        videoMakingStartedAt: null
      })
    ).toBe(null);
  });

  it("uses only the render start when the latest activity is not shown live", () => {
    expect(
      pickLiveStatusLineTimerStartedAt({
        activityHistoryEntries: [entryStartedAt("generatingVideo", 5000)],
        isLatestActivityShownLive: false,
        videoMakingStartedAt: 65_000
      })
    ).toBe(65_000);
  });
});
