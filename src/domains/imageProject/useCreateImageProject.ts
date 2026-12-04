import { useCreateNewProject } from "@domains/project/useCreateNewProject";
import { buildProjectHrefForType } from "@domains/scriptProject/utils/buildProjectHrefForType";
import { createProjectDestinationRequestAtom } from "@store/atoms/createProjectDestinationRequestAtom";
import { useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { isLocalApp } from "@/platform/localDesktop";

export const useCreateImageProject = () => {
  const { createNewProject } = useCreateNewProject();
  const router = useRouter();
  const requestProjectDestination = useSetAtom(
    createProjectDestinationRequestAtom
  );
  const [isCreatingImageProject, setIsCreatingImageProject] = useState(false);

  const createImageProject = async () => {
    if (isLocalApp) {
      requestProjectDestination("image");
      return;
    }
    setIsCreatingImageProject(true);
    try {
      const newProject = await createNewProject({ projectType: "image" });
      if (!newProject) return;
      router.push(buildProjectHrefForType(newProject.id, "image"));
    } finally {
      setIsCreatingImageProject(false);
    }
  };

  return { createImageProject, isCreatingImageProject };
};
