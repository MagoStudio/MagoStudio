import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { useSaveProjectSettingsPatch } from "./useSaveProjectSettingsPatch";

export const useWideEnvironmentReference = (projectId: string | undefined) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();
  const queryClient = useQueryClient();
  const { project, saveProjectSettingsPatchAsync, isSavingProjectSettings } =
    useSaveProjectSettingsPatch(projectId);

  const isProjectSettingsLoaded = !!project;
  const areProjectEnvironmentsWide =
    project?.settings?.environment_reference_mode === "wide";

  const refreshProjectState = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.projectState.byProjectId(projectId)
    });

  const setAreProjectEnvironmentsWide = (
    shouldProjectEnvironmentsBeWide: boolean
  ): void => {
    const pendingSave = saveProjectSettingsPatchAsync({
      environment_reference_mode: shouldProjectEnvironmentsBeWide
        ? "wide"
        : "plate"
    });
    if (!pendingSave) return;

    void pendingSave.then(refreshProjectState, () =>
      showErrorToast({
        message: t("script_project.wide_environment_save_failed.label"),
        onRetry: () =>
          setAreProjectEnvironmentsWide(shouldProjectEnvironmentsBeWide)
      })
    );
  };

  return {
    areProjectEnvironmentsWide,
    setAreProjectEnvironmentsWide,
    isWideEnvironmentReferenceEditable:
      isProjectSettingsLoaded && !isSavingProjectSettings
  };
};
