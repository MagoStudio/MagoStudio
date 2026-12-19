import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useIsTeamMember } from "@hooks/userLocalStorage";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtom } from "jotai";
import { useTranslation } from "react-i18next";

import { isLocalApp } from "@/platform/localDesktop";

import { GenerateVideoFormValues } from "../utils/generateVideoFormSchema";
import { readGenerateVideoFormValuesFromRenderSettings } from "../utils/readGenerateVideoFormValuesFromRenderSettings";
import { writeGenerateVideoFormValuesToRenderSettings } from "../utils/writeGenerateVideoFormValuesToRenderSettings";

export const useGenerateVideoFormValues = () => {
  // Finalizing a draft requires the original cloud asset and destination layer.
  // Local projects store a downloaded take with a different asset id.
  const id = useSelectedProjectId();
  const { data: origin } = useProject(id, (p) => p.origin);
  const canCreateDraft =
    useIsTeamMember() && (!isLocalApp || origin === "cloud");
  const { t } = useTranslation();
  const defaultPrompt = t("generate_video_page.prompt.default_value");
  const { storageAtom } = useRenderSettingsAtoms();
  const [storedRenderSettings, setStoredRenderSettings] = useAtom(storageAtom);

  const generateVideoFormValues = readGenerateVideoFormValuesFromRenderSettings(
    storedRenderSettings,
    defaultPrompt
  );

  const updateGenerateVideoFormValues = (
    changedFormValues:
      | Partial<GenerateVideoFormValues>
      | ((latest: GenerateVideoFormValues) => Partial<GenerateVideoFormValues>)
  ) => {
    setStoredRenderSettings((latestStoredRenderSettings) => {
      const latest = readGenerateVideoFormValuesFromRenderSettings(
        latestStoredRenderSettings,
        defaultPrompt
      );
      const changes =
        typeof changedFormValues === "function"
          ? changedFormValues(latest)
          : changedFormValues;
      return writeGenerateVideoFormValuesToRenderSettings(
        latestStoredRenderSettings,
        { ...latest, ...changes }
      );
    });
  };

  return {
    canCreateDraft,
    generateVideoFormValues: {
      ...generateVideoFormValues,
      isDraftModeOn: canCreateDraft && generateVideoFormValues.isDraftModeOn
    },
    defaultPrompt,
    updateGenerateVideoFormValues
  };
};
