import { useIsSelectedProjectATextToVideoProject } from "@domains/project/useIsSelectedProjectATextToVideoProject";
import {
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL,
  GENERATE_VIDEO_MODELS
} from "@home/generate-video/constants";
import { RENDER_MODELS } from "@models/video/constants";
import { VideoModelDefinition } from "@models/video/types";

export const useVideoModelsOfSelectedProjectType =
  (): VideoModelDefinition[] => {
    const isSelectedProjectATextToVideoProject =
      useIsSelectedProjectATextToVideoProject();
    return isSelectedProjectATextToVideoProject
      ? GENERATE_VIDEO_MODELS.map(
          (model) => GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model]
        )
      : RENDER_MODELS;
  };
