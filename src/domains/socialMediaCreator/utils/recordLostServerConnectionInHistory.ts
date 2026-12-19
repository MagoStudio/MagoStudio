import { AgentActivityHistory } from "./recordAgentActivityInHistory";

export const recordLostServerConnectionInHistory = ({
  activityHistory,
  connectionLostAt,
  connectionBackAt,
  displayedMessageCount
}: {
  activityHistory: AgentActivityHistory;
  connectionLostAt: number;
  connectionBackAt: number;
  displayedMessageCount: number;
}): AgentActivityHistory => {
  const latestEntry = activityHistory.entries.at(-1);
  const entriesWithOngoingStepFinished =
    activityHistory.isLatestEntryOngoing && latestEntry
      ? [
          ...activityHistory.entries.slice(0, -1),
          {
            ...latestEntry,
            activityFinishedAt: Math.max(
              connectionLostAt,
              latestEntry.activityStartedAt
            )
          }
        ]
      : activityHistory.entries;
  return {
    entries: [
      ...entriesWithOngoingStepFinished,
      {
        activity: "lostServerConnection",
        afterDisplayedMessageCount: displayedMessageCount,
        activityStartedAt: connectionLostAt,
        activityFinishedAt: connectionBackAt
      }
    ],
    isLatestEntryOngoing: false
  };
};
