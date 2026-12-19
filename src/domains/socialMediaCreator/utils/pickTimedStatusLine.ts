import { ShownAgentActivity } from "./recordAgentActivityInHistory";

type TimedStatusLine = {
  statusLine: string;
  shownFromMs: number;
};

const FIRST_STATUS_LINE_FROM_MS = 0;

const WRITING_SCRIPT_FROM_MS = 4000;

const CREATING_CHARACTERS_FROM_MS = 8000;
const CREATING_LOCATIONS_FROM_MS = 16_000;
const CREATING_PROPS_FROM_MS = 24_000;
const CREATING_SHOTS_FROM_MS = 32_000;

type LoopingStatusLines = {
  statusLines: string[];
  eachStatusLineShownForMs: number;
};

const VIDEO_STATUS_LINE_SHOWN_FOR_MS = 10_000;

const LOOPING_STATUS_LINES_BY_ACTIVITY: Partial<
  Record<ShownAgentActivity, LoopingStatusLines>
> = {
  generatingVideo: {
    statusLines: [
      "fineTuningPrompts",
      "checkingConsistency",
      "checkingLighting",
      "generatingVideo",
      "stillGeneratingVideo"
    ],
    eachStatusLineShownForMs: VIDEO_STATUS_LINE_SHOWN_FOR_MS
  }
};

const TIMED_STATUS_LINES_BY_ACTIVITY: Partial<
  Record<ShownAgentActivity, TimedStatusLine[]>
> = {
  writingScript: [
    { statusLine: "adjustingGenre", shownFromMs: FIRST_STATUS_LINE_FROM_MS },
    { statusLine: "writingScript", shownFromMs: WRITING_SCRIPT_FROM_MS }
  ],
  castingScript: [
    { statusLine: "castingForFree", shownFromMs: FIRST_STATUS_LINE_FROM_MS },
    {
      statusLine: "creatingCharacters",
      shownFromMs: CREATING_CHARACTERS_FROM_MS
    },
    {
      statusLine: "creatingLocations",
      shownFromMs: CREATING_LOCATIONS_FROM_MS
    },
    { statusLine: "creatingProps", shownFromMs: CREATING_PROPS_FROM_MS },
    { statusLine: "creatingShots", shownFromMs: CREATING_SHOTS_FROM_MS }
  ]
};

const pickLoopingStatusLine = (
  { statusLines, eachStatusLineShownForMs }: LoopingStatusLines,
  activityElapsedMs: number
) => {
  const shownStatusLineCount = Math.floor(
    Math.max(0, activityElapsedMs) / eachStatusLineShownForMs
  );
  return statusLines[shownStatusLineCount % statusLines.length];
};

export const pickTimedStatusLine = ({
  activity,
  activityElapsedMs
}: {
  activity: ShownAgentActivity;
  activityElapsedMs: number;
}): string | undefined => {
  const loopingStatusLines = LOOPING_STATUS_LINES_BY_ACTIVITY[activity];
  if (loopingStatusLines)
    return pickLoopingStatusLine(loopingStatusLines, activityElapsedMs);
  const timedStatusLines = TIMED_STATUS_LINES_BY_ACTIVITY[activity];
  if (!timedStatusLines) return undefined;
  const reachedStatusLine = timedStatusLines.findLast(
    ({ shownFromMs }) => activityElapsedMs >= shownFromMs
  );
  return (reachedStatusLine ?? timedStatusLines[0])?.statusLine;
};
