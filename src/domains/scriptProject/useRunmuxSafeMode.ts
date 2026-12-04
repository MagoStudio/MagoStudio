import { useSaveProjectSettingsPatch } from "./useSaveProjectSettingsPatch";

export const useRunmuxSafeMode = (projectId: string | undefined) => {
  const { project, saveProjectSettingsPatch, isSavingProjectSettings } =
    useSaveProjectSettingsPatch(projectId);

  const isRunmuxSafeModeEnabled = project?.settings.safe_mode === true;

  return {
    isRunmuxSafeModeEnabled,
    isSavingRunmuxSafeMode: isSavingProjectSettings,
    setRunmuxSafeModeEnabled: (shouldEnableRunmuxSafeMode: boolean): void =>
      saveProjectSettingsPatch({ safe_mode: shouldEnableRunmuxSafeMode })
  };
};
