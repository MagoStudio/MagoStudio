import { AgentActivity } from "../agentActivity";

export type ShownAgentActivity =
  | AgentActivity
  | "workingOnVideo"
  | "lostServerConnection";

export type AgentActivityInHistory = {
  activity: ShownAgentActivity;
  afterDisplayedMessageCount: number;
  activityStartedAt: number;
  activityFinishedAt: number | null;
};

export type AgentActivityHistory = {
  entries: AgentActivityInHistory[];
  isLatestEntryOngoing: boolean;
};

export const EMPTY_AGENT_ACTIVITY_HISTORY: AgentActivityHistory = {
  entries: [],
  isLatestEntryOngoing: false
};

const ACTIVITIES_LEFT_OUT_OF_HISTORY: ShownAgentActivity[] = ["thinking"];
const ACTIVITIES_THAT_NEITHER_START_NOR_END_A_STEP: ShownAgentActivity[] = [
  "workingOnVideo"
];

const placeOngoingEntryAfterRequestsThatArrivedLate = (
  activityHistory: AgentActivityHistory,
  displayedMessageRoles: ("user" | "assistant")[]
): AgentActivityHistory => {
  const latestEntry = activityHistory.entries.at(-1);
  if (!activityHistory.isLatestEntryOngoing || !latestEntry)
    return activityHistory;
  const messagesAfterLatestEntry = displayedMessageRoles.slice(
    latestEntry.afterDisplayedMessageCount
  );
  const haveOnlyUserMessagesArrivedSinceLatestEntryStarted =
    messagesAfterLatestEntry.length > 0 &&
    messagesAfterLatestEntry.every((role) => role === "user");
  if (!haveOnlyUserMessagesArrivedSinceLatestEntryStarted)
    return activityHistory;
  return {
    ...activityHistory,
    entries: [
      ...activityHistory.entries.slice(0, -1),
      {
        ...latestEntry,
        afterDisplayedMessageCount: displayedMessageRoles.length
      }
    ]
  };
};

const finishOngoingEntry = (
  activityHistory: AgentActivityHistory,
  now: number
): AgentActivityHistory => {
  const latestEntry = activityHistory.entries.at(-1);
  if (!activityHistory.isLatestEntryOngoing || !latestEntry)
    return activityHistory;
  return {
    entries: [
      ...activityHistory.entries.slice(0, -1),
      { ...latestEntry, activityFinishedAt: now }
    ],
    isLatestEntryOngoing: false
  };
};

export const recordAgentActivityInHistory = ({
  activityHistory,
  shownActivity,
  displayedMessageRoles,
  now
}: {
  activityHistory: AgentActivityHistory;
  shownActivity: ShownAgentActivity | undefined;
  displayedMessageRoles: ("user" | "assistant")[];
  now: number;
}): AgentActivityHistory => {
  const historyWithLateRequestsPlaced =
    placeOngoingEntryAfterRequestsThatArrivedLate(
      activityHistory,
      displayedMessageRoles
    );
  if (
    shownActivity &&
    ACTIVITIES_THAT_NEITHER_START_NOR_END_A_STEP.includes(shownActivity)
  )
    return historyWithLateRequestsPlaced;

  const isShownActivityAStep =
    shownActivity !== undefined &&
    !ACTIVITIES_LEFT_OUT_OF_HISTORY.includes(shownActivity);
  if (!isShownActivityAStep)
    return finishOngoingEntry(historyWithLateRequestsPlaced, now);

  const isShownActivityTheOngoingStep =
    historyWithLateRequestsPlaced.isLatestEntryOngoing &&
    historyWithLateRequestsPlaced.entries.at(-1)?.activity === shownActivity;
  if (isShownActivityTheOngoingStep) return historyWithLateRequestsPlaced;

  const historyWithPreviousStepFinished = finishOngoingEntry(
    historyWithLateRequestsPlaced,
    now
  );
  const latestEntry = historyWithPreviousStepFinished.entries.at(-1);
  const isSameStepResumingWithNoNewMessage =
    latestEntry !== undefined &&
    latestEntry.activity === shownActivity &&
    latestEntry.afterDisplayedMessageCount === displayedMessageRoles.length;
  if (isSameStepResumingWithNoNewMessage)
    return {
      entries: [
        ...historyWithPreviousStepFinished.entries.slice(0, -1),
        { ...latestEntry, activityFinishedAt: null }
      ],
      isLatestEntryOngoing: true
    };

  return {
    entries: [
      ...historyWithPreviousStepFinished.entries,
      {
        activity: shownActivity,
        afterDisplayedMessageCount: displayedMessageRoles.length,
        activityStartedAt: now,
        activityFinishedAt: null
      }
    ],
    isLatestEntryOngoing: true
  };
};
