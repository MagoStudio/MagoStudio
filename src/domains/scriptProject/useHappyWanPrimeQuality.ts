import { useSaveProjectSettingsPatch } from "./useSaveProjectSettingsPatch";

export const useHappyWanPrimeQuality = (projectId: string | undefined) => {
  const { project, saveProjectSettingsPatch, isSavingProjectSettings } =
    useSaveProjectSettingsPatch(projectId);

  const isHappyWanPrimeSelected = project?.settings.happy_wan_prime === true;

  return {
    isHappyWanPrimeSelected,
    isSavingHappyWanPrimeQuality: isSavingProjectSettings,
    setHappyWanPrimeSelected: (shouldSelectHappyWanPrime: boolean): void =>
      saveProjectSettingsPatch({ happy_wan_prime: shouldSelectHappyWanPrime })
  };
};
