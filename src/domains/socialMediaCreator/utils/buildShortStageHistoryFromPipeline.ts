import {
  SHORT_PIPELINE_STAGES,
  SHORT_PIPELINE_STAGES_WITH_UPSCALE,
  ShortPipeline,
  ShortPipelineStage
} from "@schemas/short";

import {
  AgentActivityHistory,
  EMPTY_AGENT_ACTIVITY_HISTORY
} from "./recordAgentActivityInHistory";
import { AGENT_ACTIVITY_BY_SHORT_STAGE } from "./resolveShortAgentActivity";

const UNKNOWN_STAGE_START_TIME = 0;

export const buildShortStageHistoryFromPipeline = ({
  shortPipeline,
  afterDisplayedMessageCount,
  hasStory = false
}: {
  shortPipeline: ShortPipeline;
  afterDisplayedMessageCount: number;
  hasStory?: boolean;
}): AgentActivityHistory => {
  const hasShortRunFinished = shortPipeline.status === "done";
  const isWaitingAtStop = shortPipeline.status === "awaiting_go_ahead";
  const isVideoUpscaleTheLatestStage = shortPipeline.stage === "upscale";
  const currentStageIndex =
    shortPipeline.stage && shortPipeline.stage !== "story"
      ? SHORT_PIPELINE_STAGES_WITH_UPSCALE.indexOf(shortPipeline.stage)
      : 0;
  const finishedStages: ShortPipelineStage[] =
    shortPipeline.stage === "story"
      ? isWaitingAtStop
        ? ["story"]
        : []
      : hasShortRunFinished && isVideoUpscaleTheLatestStage
        ? [...SHORT_PIPELINE_STAGES_WITH_UPSCALE]
        : hasShortRunFinished
          ? [...SHORT_PIPELINE_STAGES]
          : SHORT_PIPELINE_STAGES_WITH_UPSCALE.slice(
              0,
              currentStageIndex + (isWaitingAtStop ? 1 : 0)
            );
  const isPastTheStory = hasStory && shortPipeline.stage !== "story";
  const finishedActivities = [
    ...new Set(
      (isPastTheStory
        ? (["story", ...finishedStages] as ShortPipelineStage[])
        : finishedStages
      ).map((stage) => AGENT_ACTIVITY_BY_SHORT_STAGE[stage])
    )
  ];
  if (finishedActivities.length === 0) return EMPTY_AGENT_ACTIVITY_HISTORY;
  return {
    entries: finishedActivities.map((activity) => ({
      activity,
      afterDisplayedMessageCount,
      activityStartedAt: UNKNOWN_STAGE_START_TIME,
      activityFinishedAt: null
    })),
    isLatestEntryOngoing: false
  };
};
