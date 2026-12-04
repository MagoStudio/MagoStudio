import { ProjectType } from "@schemas/scriptProject";

import { useProject } from "./useProject";
import { useSelectedProjectId } from "./useSelectedProjectId";

export const useSelectedProjectType = (): ProjectType | undefined => {
  const selectedProjectId = useSelectedProjectId();
  const { data: selectedProjectType } = useProject(
    selectedProjectId,
    (selectedProject) => selectedProject.type
  );

  return selectedProjectType;
};
