import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";

import { isLocalApp } from "@/platform/localDesktop";
import { isVideoModelAvailable } from "@/platform/renderTarget";

import { GENERATE_VIDEO_MODELS } from "../constants";

export const useAvailableGenerateVideoModels = () => {
  const projectId = useSelectedProjectId();
  const { data: origin } = useProject(projectId, (project) => project.origin);
  return GENERATE_VIDEO_MODELS.filter((model) =>
    isLocalApp
      ? isVideoModelAvailable(model) &&
        (model !== "minimax_h3_local" || origin === "local")
      : model !== "minimax_h3_local"
  );
};
