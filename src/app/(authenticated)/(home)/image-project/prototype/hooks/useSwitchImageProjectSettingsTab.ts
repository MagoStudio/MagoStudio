import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { buildImg2ImgFormValuesForModel } from "@home/components/Navbar/Img2ImgModalV2/utils/buildImg2ImgFormValuesForModel";
import { useFormContext } from "react-hook-form";

import {
  DEFAULT_IMAGE_MODEL_BY_SETTINGS_TAB,
  IMAGE_MODELS_BY_SETTINGS_TAB,
  ImageProjectSettingsTab
} from "../imageProjectSettingsTab";

export const useSwitchImageProjectSettingsTab = (
  onSelectedSettingsTabChange: (settingsTab: ImageProjectSettingsTab) => void
) => {
  const { getValues, reset } = useFormContext<Img2ImgType>();

  return (settingsTab: ImageProjectSettingsTab) => {
    const currentValues = getValues();
    const valuesForSettingsTab: Img2ImgType =
      settingsTab === "create"
        ? { ...currentValues, uploadedImageId: undefined }
        : currentValues;
    const isSelectedModelOnSettingsTab = IMAGE_MODELS_BY_SETTINGS_TAB[
      settingsTab
    ].includes(currentValues.model);

    reset(
      isSelectedModelOnSettingsTab
        ? valuesForSettingsTab
        : buildImg2ImgFormValuesForModel(
            valuesForSettingsTab,
            DEFAULT_IMAGE_MODEL_BY_SETTINGS_TAB[settingsTab]
          )
    );
    onSelectedSettingsTabChange(settingsTab);
  };
};
