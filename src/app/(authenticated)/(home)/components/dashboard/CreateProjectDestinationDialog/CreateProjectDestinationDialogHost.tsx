import { useOpenLocalSetupWizard } from "@app/components/LocalSetupWizard/hooks/useOpenLocalSetupWizard";
import { useCreateNewProject } from "@domains/project/useCreateNewProject";
import { useCreateScriptProject } from "@domains/scriptProject/useCreateScriptProject";
import { buildProjectHrefForType } from "@domains/scriptProject/utils/buildProjectHrefForType";
import { useNewVideoProjectModal } from "@home/components/dashboard/ProjectModal/useNewVideoProjectModal";
import { createProjectDestinationRequestAtom } from "@store/atoms/createProjectDestinationRequestAtom";
import { useToast } from "@store/useToast";
import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ProjectCreationTarget } from "@/domains/project/projectCreationTarget";

import { CreateProjectDestinationDialog } from "./CreateProjectDestinationDialog";
import { useProjectCreationReadiness } from "./hooks/useProjectCreationReadiness";

export const CreateProjectDestinationDialogHost: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { showErrorToast } = useToast();
  const [request, setRequest] = useAtom(createProjectDestinationRequestAtom);
  const { isLocalProjectCreationReady, isCloudProjectCreationReady } =
    useProjectCreationReadiness();
  const { createNewProject } = useCreateNewProject();
  const { createScriptProject, isCreatingScriptProject } =
    useCreateScriptProject();
  const { openNewVideoProjectModal, newVideoProjectModal } =
    useNewVideoProjectModal();
  const openLocalSetupWizard = useOpenLocalSetupWizard();
  const [isCreatingVideoProject, setIsCreatingVideoProject] = useState(false);

  const closeDialog = () => setRequest(null);

  const createVideoProject = async (creationTarget: ProjectCreationTarget) => {
    setIsCreatingVideoProject(true);
    try {
      if (typeof request !== "string") return;
      const newProject = await createNewProject({
        creationTarget,
        projectType: request
      });
      closeDialog();
      if (!newProject) return;
      if (request === "timeline") {
        openNewVideoProjectModal(newProject);
        return;
      }
      router.push(buildProjectHrefForType(newProject.id, request));
    } finally {
      setIsCreatingVideoProject(false);
    }
  };

  const createProjectOfRequestedType = (
    creationTarget: ProjectCreationTarget
  ) => {
    if (request && typeof request !== "string") {
      closeDialog();
      request.onSelect(creationTarget);
      return;
    }
    if (request === "script_to_shots") {
      void createScriptProject(creationTarget)
        .then(closeDialog)
        .catch(() => undefined);
      return;
    }
    void createVideoProject(creationTarget).catch(() => undefined);
  };

  return (
    <>
      {request && (
        <CreateProjectDestinationDialog
          projectType={typeof request === "string" ? request : request.type}
          isOpen
          onOpenChange={(isOpen) => {
            if (!isOpen) closeDialog();
          }}
          isLocalProjectCreationReady={isLocalProjectCreationReady}
          isCloudProjectCreationReady={isCloudProjectCreationReady}
          isCreatingProject={isCreatingVideoProject || isCreatingScriptProject}
          onCreateProject={createProjectOfRequestedType}
          onSetUpLocalRendering={() => {
            closeDialog();
            openLocalSetupWizard();
          }}
          onSignInToCloud={() => {
            closeDialog();
            void window.mago.account.signOut().catch(() => {
              showErrorToast({
                message: t("notifications.cloud_sign_in_failed.description")
              });
            });
          }}
        />
      )}
      {newVideoProjectModal}
    </>
  );
};
