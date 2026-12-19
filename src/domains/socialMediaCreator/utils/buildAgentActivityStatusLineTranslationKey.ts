import { pickTimedStatusLine } from "./pickTimedStatusLine";
import { ShownAgentActivity } from "./recordAgentActivityInHistory";

export const buildAgentActivityStatusLineTranslationKey = ({
  activity,
  activityElapsedMs
}: {
  activity: ShownAgentActivity;
  activityElapsedMs: number;
}) => {
  const timedStatusLine = pickTimedStatusLine({ activity, activityElapsedMs });
  return timedStatusLine === undefined
    ? `social_media_creator.agentActivity.${activity}`
    : `social_media_creator.timedStatusLines.${activity}.${timedStatusLine}`;
};
