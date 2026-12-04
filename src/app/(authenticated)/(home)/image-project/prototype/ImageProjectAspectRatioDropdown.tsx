import { DropdownWithLabelInside } from "@components/DropdownWithLabelInside";
import {
  IMAGE_TO_EDIT_ASPECT_RATIO,
  ImageProjectAspectRatio
} from "@domains/imageProject/constants";
import { SCRIPT_PROJECT_ASPECT_RATIOS } from "@domains/scriptProject/constants";
import { useTranslation } from "react-i18next";

import { ImageProjectSettingsTab } from "./imageProjectSettingsTab";

type Props = {
  selectedSettingsTab: ImageProjectSettingsTab;
  selectedAspectRatio: ImageProjectAspectRatio;
  onSelectedAspectRatioChange: (aspectRatio: ImageProjectAspectRatio) => void;
};

const isImageProjectAspectRatio = (
  key: unknown
): key is ImageProjectAspectRatio =>
  key === IMAGE_TO_EDIT_ASPECT_RATIO ||
  SCRIPT_PROJECT_ASPECT_RATIOS.some((ratio) => ratio.id === key);

export const ImageProjectAspectRatioDropdown: React.FC<Props> = ({
  selectedSettingsTab,
  selectedAspectRatio,
  onSelectedAspectRatioChange
}) => {
  const { t } = useTranslation();
  const isImageToEditAspectRatioOffered = selectedSettingsTab === "edit";
  const namedAspectRatioItems = SCRIPT_PROJECT_ASPECT_RATIOS.map((ratio) => ({
    key: ratio.id,
    label: ratio.id
  }));
  const aspectRatioItems = isImageToEditAspectRatioOffered
    ? [
        {
          key: IMAGE_TO_EDIT_ASPECT_RATIO,
          label: t("image_project.aspect_ratio.auto.label")
        },
        ...namedAspectRatioItems
      ]
    : namedAspectRatioItems;

  return (
    <DropdownWithLabelInside
      label={t("image_project.aspect_ratio.label")}
      tooltip={
        isImageToEditAspectRatioOffered
          ? t("image_project.aspect_ratio.edit_tooltip")
          : undefined
      }
      items={aspectRatioItems}
      selectedKey={selectedAspectRatio}
      onSelectionChange={(key) => {
        if (isImageProjectAspectRatio(key)) onSelectedAspectRatioChange(key);
      }}
      data-testid="image-project-aspect-ratio"
    />
  );
};
