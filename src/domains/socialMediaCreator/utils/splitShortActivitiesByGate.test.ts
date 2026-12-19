import { describe, expect, it } from "vitest";

import {
  AgentActivityInHistory,
  ShownAgentActivity
} from "./recordAgentActivityInHistory";
import { splitShortActivitiesByGate } from "./splitShortActivitiesByGate";

const buildActivities = (
  activities: ShownAgentActivity[]
): AgentActivityInHistory[] =>
  activities.map((activity) => ({
    activity,
    afterDisplayedMessageCount: 2,
    activityStartedAt: 0,
    activityFinishedAt: null
  }));

const listActivityNamesByGate = (activities: ShownAgentActivity[]) =>
  Object.fromEntries(
    Object.entries(splitShortActivitiesByGate(buildActivities(activities))).map(
      ([step, finishedActivities]) => [
        step,
        finishedActivities.map(({ activity }) => activity)
      ]
    )
  );

describe("splitShortActivitiesByGate", () => {
  it("puts each activity with the result it leads to", () => {
    expect(
      listActivityNamesByGate([
        "writingStory",
        "writingScript",
        "castingScript",
        "creatingAssets",
        "connectingAssetsToScenes",
        "generatingVideo",
        "combiningScenes"
      ])
    ).toEqual({
      storyActivities: ["writingStory"],
      scriptActivities: ["writingScript"],
      pictureActivities: [
        "castingScript",
        "creatingAssets",
        "connectingAssetsToScenes"
      ],
      videoActivities: ["generatingVideo", "combiningScenes"]
    });
  });

  it("keeps a lost connection beside the activity it interrupted", () => {
    expect(
      listActivityNamesByGate([
        "writingStory",
        "lostServerConnection",
        "writingScript",
        "creatingAssets",
        "lostServerConnection"
      ])
    ).toEqual({
      storyActivities: ["writingStory"],
      scriptActivities: ["lostServerConnection", "writingScript"],
      pictureActivities: ["creatingAssets", "lostServerConnection"],
      videoActivities: []
    });
  });

  it("keeps the script's activity after a story that was already written", () => {
    expect(listActivityNamesByGate(["writingScript"])).toEqual({
      storyActivities: [],
      scriptActivities: ["writingScript"],
      pictureActivities: [],
      videoActivities: []
    });
  });
});
