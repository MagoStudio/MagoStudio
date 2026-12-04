import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtom } from "jotai";
import { useTranslation } from "react-i18next";

import { GenerateVideoFormValues } from "../utils/generateVideoFormSchema";
import { readGenerateVideoFormValuesFromRenderSettings } from "../utils/readGenerateVideoFormValuesFromRenderSettings";
import { writeGenerateVideoFormValuesToRenderSettings } from "../utils/writeGenerateVideoFormValuesToRenderSettings";

export const useGenerateVideoFormValues = () => {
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
    generateVideoFormValues,
    defaultPrompt,
    updateGenerateVideoFormValues
  };
};
