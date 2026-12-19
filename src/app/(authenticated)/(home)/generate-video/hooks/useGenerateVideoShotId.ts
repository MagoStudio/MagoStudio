import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { TEXT_TO_VIDEO_PROJECT_TYPE } from "@domains/scriptProject/constants";
import { useSelectedShotId } from "@domains/shot/useSelectedShotId";

export const useGenerateVideoShotId = (): string | undefined => {
  const selectedProjectId = useSelectedProjectId();
  const { selectedShotId } = useSelectedShotId();
  const { data: shotIdsOfTextToVideoProject } = useProject(
    selectedProjectId,
    (project) =>
      project.type === TEXT_TO_VIDEO_PROJECT_TYPE
        ? (project.timelines ?? []).map((shot) => shot.id)
        : undefined
  );

  if (!shotIdsOfTextToVideoProject) return undefined;

  const isSelectedShotInProject =
    !!selectedShotId && shotIdsOfTextToVideoProject.includes(selectedShotId);
  if (isSelectedShotInProject) return selectedShotId;

  return shotIdsOfTextToVideoProject[0];
};
