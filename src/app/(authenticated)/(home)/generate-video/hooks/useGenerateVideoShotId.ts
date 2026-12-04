import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useSelectedShotId } from "@domains/shot/useSelectedShotId";

export const useGenerateVideoShotId = (): string | undefined => {
  const selectedProjectId = useSelectedProjectId();
  const { selectedShotId } = useSelectedShotId();
  const { data: firstShotIdOfTextToVideoProject } = useProject(
    selectedProjectId,
    (textToVideoProject) => textToVideoProject.timelines?.[0]?.id
  );

  return selectedShotId ?? firstShotIdOfTextToVideoProject;
};
