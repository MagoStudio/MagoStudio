import { describe, expect, it } from "vitest";

import {
  AgentActivityHistory,
  recordAgentActivityInHistory
} from "./recordAgentActivityInHistory";
import { recordLostServerConnectionInHistory } from "./recordLostServerConnectionInHistory";

const historyWithOngoingStep: AgentActivityHistory = {
  entries: [
    {
      activity: "writingScript",
      afterDisplayedMessageCount: 2,
      activityStartedAt: 1000,
      activityFinishedAt: 5000
    },
    {
      activity: "creatingAssets",
      afterDisplayedMessageCount: 2,
      activityStartedAt: 5000,
      activityFinishedAt: null
    }
  ],
  isLatestEntryOngoing: true
};

describe("recordLostServerConnectionInHistory", () => {
  it("finishes the step shown when the connection was lost, then adds the lost connection", () => {
    const recordedHistory = recordLostServerConnectionInHistory({
      activityHistory: historyWithOngoingStep,
      connectionLostAt: 9000,
      connectionBackAt: 40_000,
      displayedMessageCount: 2
    });

    expect(recordedHistory).toEqual({
      entries: [
        historyWithOngoingStep.entries[0],
        { ...historyWithOngoingStep.entries[1], activityFinishedAt: 9000 },
        {
          activity: "lostServerConnection",
          afterDisplayedMessageCount: 2,
          activityStartedAt: 9000,
          activityFinishedAt: 40_000
        }
      ],
      isLatestEntryOngoing: false
    });
  });

  it("never finishes a step before it started", () => {
    const recordedHistory = recordLostServerConnectionInHistory({
      activityHistory: historyWithOngoingStep,
      connectionLostAt: 4000,
      connectionBackAt: 40_000,
      displayedMessageCount: 2
    });

    expect(recordedHistory.entries[1].activityFinishedAt).toBe(5000);
  });

  it("leaves finished steps alone when nothing was ongoing", () => {
    const finishedHistory: AgentActivityHistory = {
      entries: [historyWithOngoingStep.entries[0]],
      isLatestEntryOngoing: false
    };

    const recordedHistory = recordLostServerConnectionInHistory({
      activityHistory: finishedHistory,
      connectionLostAt: 9000,
      connectionBackAt: 40_000,
      displayedMessageCount: 3
    });

    expect(recordedHistory.entries).toEqual([
      historyWithOngoingStep.entries[0],
      {
        activity: "lostServerConnection",
        afterDisplayedMessageCount: 3,
        activityStartedAt: 9000,
        activityFinishedAt: 40_000
      }
    ]);
  });

  it("lets the interrupted step start again as a new line once the server answers", () => {
    const historyAfterConnectionCameBack = recordAgentActivityInHistory({
      activityHistory: recordLostServerConnectionInHistory({
        activityHistory: historyWithOngoingStep,
        connectionLostAt: 9000,
        connectionBackAt: 40_000,
        displayedMessageCount: 2
      }),
      shownActivity: "creatingAssets",
      displayedMessageRoles: ["assistant", "user"],
      now: 40_000
    });

    expect(
      historyAfterConnectionCameBack.entries.map((entry) => entry.activity)
    ).toEqual([
      "writingScript",
      "creatingAssets",
      "lostServerConnection",
      "creatingAssets"
    ]);
    expect(historyAfterConnectionCameBack.isLatestEntryOngoing).toBe(true);
  });
});
