import { describe, expect, it } from "vitest";

import {
  AgentActivityHistory,
  EMPTY_AGENT_ACTIVITY_HISTORY,
  recordAgentActivityInHistory,
  ShownAgentActivity
} from "./recordAgentActivityInHistory";

type ChatRole = "user" | "assistant";

const MS_BETWEEN_RENDERS = 1000;

const playActivities = (
  steps: { shownActivity: ShownAgentActivity | undefined; roles: ChatRole[] }[]
): AgentActivityHistory =>
  steps.reduce(
    (activityHistory, { shownActivity, roles }, stepIndex) =>
      recordAgentActivityInHistory({
        activityHistory,
        shownActivity,
        displayedMessageRoles: roles,
        now: stepIndex * MS_BETWEEN_RENDERS
      }),
    EMPTY_AGENT_ACTIVITY_HISTORY
  );

const listActivitiesWithMessageCount = (
  activityHistory: AgentActivityHistory
) =>
  activityHistory.entries.map(({ activity, afterDisplayedMessageCount }) => ({
    activity,
    afterDisplayedMessageCount
  }));

describe("recordAgentActivityInHistory", () => {
  it("keeps every step of a run in the order it happened, after the request", () => {
    const roles: ChatRole[] = ["assistant", "user"];

    const activityHistory = playActivities([
      { shownActivity: "writingScript", roles },
      { shownActivity: "castingScript", roles },
      { shownActivity: "workingOutPrice", roles },
      { shownActivity: undefined, roles }
    ]);

    expect(listActivitiesWithMessageCount(activityHistory)).toEqual([
      { activity: "writingScript", afterDisplayedMessageCount: 2 },
      { activity: "castingScript", afterDisplayedMessageCount: 2 },
      { activity: "workingOutPrice", afterDisplayedMessageCount: 2 }
    ]);
    expect(activityHistory.isLatestEntryOngoing).toBe(false);
  });

  it("keeps when each step started and finished", () => {
    const roles: ChatRole[] = ["assistant", "user"];

    const activityHistory = playActivities([
      { shownActivity: "writingScript", roles },
      { shownActivity: "writingScript", roles },
      { shownActivity: "castingScript", roles },
      { shownActivity: undefined, roles }
    ]);

    expect(
      activityHistory.entries.map(
        ({ activityStartedAt, activityFinishedAt }) => ({
          activityStartedAt,
          activityFinishedAt
        })
      )
    ).toEqual([
      { activityStartedAt: 0, activityFinishedAt: 2000 },
      { activityStartedAt: 2000, activityFinishedAt: 3000 }
    ]);
  });

  it("records a step once while it stays on screen", () => {
    const roles: ChatRole[] = ["assistant", "user"];

    const activityHistory = playActivities([
      { shownActivity: "castingScript", roles },
      { shownActivity: "castingScript", roles },
      { shownActivity: "workingOnVideo", roles },
      { shownActivity: "castingScript", roles }
    ]);

    expect(listActivitiesWithMessageCount(activityHistory)).toEqual([
      { activity: "castingScript", afterDisplayedMessageCount: 2 }
    ]);
  });

  it("joins a step that comes back after a gap with no new message", () => {
    const roles: ChatRole[] = ["assistant", "user"];

    const activityHistory = playActivities([
      { shownActivity: "writingScript", roles },
      { shownActivity: undefined, roles },
      { shownActivity: "writingScript", roles }
    ]);

    expect(activityHistory).toEqual({
      entries: [
        {
          activity: "writingScript",
          afterDisplayedMessageCount: 2,
          activityStartedAt: 0,
          activityFinishedAt: null
        }
      ],
      isLatestEntryOngoing: true
    });
  });

  it("records the same step again when it starts again after a new message", () => {
    const roles: ChatRole[] = ["assistant", "user"];

    const activityHistory = playActivities([
      { shownActivity: "writingScript", roles },
      { shownActivity: undefined, roles },
      { shownActivity: "writingScript", roles: [...roles, "user"] }
    ]);

    expect(listActivitiesWithMessageCount(activityHistory)).toEqual([
      { activity: "writingScript", afterDisplayedMessageCount: 2 },
      { activity: "writingScript", afterDisplayedMessageCount: 3 }
    ]);
  });

  it("leaves the Agent thinking about a reply out of the history", () => {
    const activityHistory = playActivities([
      { shownActivity: "thinking", roles: ["assistant", "user"] },
      { shownActivity: undefined, roles: ["assistant", "user", "assistant"] }
    ]);

    expect(activityHistory.entries).toEqual([]);
  });

  it("places a step after the request that reached the chat once the step had started", () => {
    const activityHistory = playActivities([
      { shownActivity: "writingScript", roles: ["assistant"] },
      { shownActivity: "writingScript", roles: ["assistant", "user"] }
    ]);

    expect(listActivitiesWithMessageCount(activityHistory)).toEqual([
      { activity: "writingScript", afterDisplayedMessageCount: 2 }
    ]);
  });

  it("keeps a step before a reply that arrived while it ran", () => {
    const activityHistory = playActivities([
      { shownActivity: "creatingAssets", roles: ["assistant", "user"] },
      {
        shownActivity: "creatingAssets",
        roles: ["assistant", "user", "assistant"]
      }
    ]);

    expect(listActivitiesWithMessageCount(activityHistory)).toEqual([
      { activity: "creatingAssets", afterDisplayedMessageCount: 2 }
    ]);
  });
});
