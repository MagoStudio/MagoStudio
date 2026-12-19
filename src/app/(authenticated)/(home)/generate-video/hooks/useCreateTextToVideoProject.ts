import { useCreateNewProject } from "@domains/project/useCreateNewProject";
import { TEXT_TO_VIDEO_PROJECT_TYPE } from "@domains/scriptProject/constants";
import { buildProjectHrefForType } from "@domains/scriptProject/utils/buildProjectHrefForType";
import { useIsSettingsEditorOpenAtom } from "@store/atoms";
import { createProjectDestinationRequestAtom } from "@store/atoms/createProjectDestinationRequestAtom";
import { useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { isLocalApp } from "@/platform/localDesktop";

export const useCreateTextToVideoProject = () => {
  const router = useRouter();
  const requestProjectDestination = useSetAtom(
    createProjectDestinationRequestAtom
  );
  const { createNewProject } = useCreateNewProject();
  const setIsSettingsEditorOpen = useSetAtom(useIsSettingsEditorOpenAtom());
  const [isCreatingTextToVideoProject, setIsCreatingTextToVideoProject] =
    useState(false);

  const createTextToVideoProject = async () => {
    if (isLocalApp) {
      requestProjectDestination(TEXT_TO_VIDEO_PROJECT_TYPE);
      return;
    }
    setIsCreatingTextToVideoProject(true);
    try {
      const newTextToVideoProject = await createNewProject({
        projectType: TEXT_TO_VIDEO_PROJECT_TYPE
      });
      if (!newTextToVideoProject) return;
      setIsSettingsEditorOpen(true);
      router.push(
        buildProjectHrefForType(
          newTextToVideoProject.id,
          TEXT_TO_VIDEO_PROJECT_TYPE
        )
      );
    } catch (err) {
      console.error("Creating a Text to Video Project failed:", err);
    } finally {
      setIsCreatingTextToVideoProject(false);
    }
  };

  return { createTextToVideoProject, isCreatingTextToVideoProject };
};
