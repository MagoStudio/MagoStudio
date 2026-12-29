import { ShortMode, ShortPipeline, ShortPipelineStage } from "@schemas/short";

import { AgentActivity } from "../agentActivity";

export const AGENT_ACTIVITY_BY_SHORT_STAGE: Record<
  ShortPipelineStage,
  AgentActivity
> = {
  story: "writingStory",
  script: "writingScript",
  cast: "castingScript",
  images: "creatingAssets",
  scenes: "generatingVideo",
  export: "combiningScenes",
  upscale: "upscalingVideo"
};

export const resolveShortAgentActivity = ({
  isShortBeingCreated,
  isStoryWrittenFirst = false,
  isChatReplyPending,
  isShortVideoBeingRendered,
  shortMode,
  areNewAssetsAskedFor = false,
  shortPipeline
}: {
  isShortBeingCreated: boolean;
  isStoryWrittenFirst?: boolean;
  isChatReplyPending: boolean;
  isShortVideoBeingRendered: boolean;
  shortMode: ShortMode | undefined;
  areNewAssetsAskedFor?: boolean;
  shortPipeline: ShortPipeline | undefined;
}): AgentActivity | undefined => {
  if (isShortBeingCreated)
    return isStoryWrittenFirst ? "writingStory" : "writingScript";
  const isShortPipelineRunning =
    shortPipeline?.status === "running" && shortPipeline.stage !== null;
  if (isShortPipelineRunning && shortPipeline.stage) {
    const isSceneStagePreparingScenesForRenderApproval =
      shortPipeline.stage === "scenes" &&
      shortMode === "manual" &&
      !isShortVideoBeingRendered;
    if (isSceneStagePreparingScenesForRenderApproval) return "preparingScenes";
    if (shortPipeline.stage === "images" && areNewAssetsAskedFor)
      return "generatingNewAssets";
    return AGENT_ACTIVITY_BY_SHORT_STAGE[shortPipeline.stage];
  }
  if (isChatReplyPending) return "thinking";
  return undefined;
};
