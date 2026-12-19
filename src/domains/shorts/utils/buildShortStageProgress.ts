import {
  SHORT_PIPELINE_STAGES,
  SHORT_PIPELINE_STAGES_WITH_UPSCALE,
  type ShortPipeline,
  type ShortPipelineStage
} from "@schemas/short";

export type ShortStageState = "done" | "current" | "failed" | "upcoming";

export type ShortStageProgress = {
  stage: ShortPipelineStage;
  state: ShortStageState;
};

const resolveCurrentStageState = (
  status: ShortPipeline["status"]
): ShortStageState => (status === "failed" ? "failed" : "current");

export const buildShortStageProgress = (
  pipeline: ShortPipeline
): ShortStageProgress[] => {
  if (pipeline.status === "done") {
    return SHORT_PIPELINE_STAGES.map((stage) => ({ stage, state: "done" }));
  }
  const isVideoUpscaleTheCurrentStage = pipeline.stage === "upscale";
  const currentStageIndex = isVideoUpscaleTheCurrentStage
    ? SHORT_PIPELINE_STAGES.length
    : pipeline.stage && pipeline.stage !== "story"
      ? SHORT_PIPELINE_STAGES_WITH_UPSCALE.indexOf(pipeline.stage)
      : -1;
  return SHORT_PIPELINE_STAGES.map((stage, stageIndex) => {
    if (currentStageIndex < 0 || stageIndex > currentStageIndex) {
      return { stage, state: "upcoming" };
    }
    if (stageIndex < currentStageIndex) {
      return { stage, state: "done" };
    }
    return { stage, state: resolveCurrentStageState(pipeline.status) };
  });
};
