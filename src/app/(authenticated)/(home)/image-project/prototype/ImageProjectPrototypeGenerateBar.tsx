import { CloudRenderLockTooltip } from "@app/components/CloudRenderLock/CloudRenderLockTooltip";
import { CreditCoin } from "@components/CreditCoin";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { useCloudRenderLockReason } from "@domains/cloud/useCloudRenderLockReason";
import {
  ImageProjectAspectRatio,
  MAX_LOCAL_IMAGE_EDIT_INPUTS
} from "@domains/imageProject/constants";
import { useGenerateImageProjectImage } from "@domains/imageProject/useGenerateImageProjectImage";
import { collectImageProjectInputImageIds } from "@domains/imageProject/utils/collectImageProjectInputImageIds";
import { LocalSheetRenderModel } from "@domains/scriptProject/constants";
import {
  Img2ImgType,
  ModelSchemaMap
} from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { ImageProjectSettingsTab } from "./imageProjectSettingsTab";

type Props = {
  projectId: string;
  localModel?: LocalSheetRenderModel;
  selectedSettingsTab: ImageProjectSettingsTab;
  selectedAspectRatio: ImageProjectAspectRatio;
  isAnyImageUploading: boolean;
};

export const ImageProjectPrototypeGenerateBar: React.FC<Props> = ({
  projectId,
  localModel,
  selectedSettingsTab,
  selectedAspectRatio,
  isAnyImageUploading
}) => {
  const { t } = useTranslation();
  const values = useWatch<Img2ImgType>() as Img2ImgType;
  const {
    generateImage,
    isGeneratingImage,
    isProjectLoading,
    isOutputSizeLoading,
    isImageToEditSizeUnreadable,
    selectedModelNeedsInputImage,
    estimatedRenderCredits
  } = useGenerateImageProjectImage(
    projectId,
    values,
    selectedSettingsTab,
    selectedAspectRatio,
    localModel
  );

  const isPromptEmpty = !values.prompt?.trim();
  const tooManyLocalInputs =
    localModel &&
    collectImageProjectInputImageIds(values).length >
      MAX_LOCAL_IMAGE_EDIT_INPUTS;
  const isEditTabMissingImageToEdit =
    selectedSettingsTab === "edit" && !values.uploadedImageId;
  const cloudRenderLockReason = useCloudRenderLockReason({
    isRenderedInMagoCloud: !localModel
  });
  const isGenerateDisabled =
    !!cloudRenderLockReason ||
    isPromptEmpty ||
    tooManyLocalInputs ||
    isEditTabMissingImageToEdit ||
    isImageToEditSizeUnreadable ||
    isProjectLoading ||
    selectedModelNeedsInputImage ||
    isGeneratingImage ||
    isOutputSizeLoading ||
    isAnyImageUploading;

  const handleGenerate = () => {
    void generateImage().catch(() => undefined);
  };

  return (
    <>
      {tooManyLocalInputs && (
        <div className="px-3 py-2 border-r border-glyph-invert-main">
          <Text variant="sm" color="glyph-error">
            {t("image_project.too_many_local_inputs", {
              count: MAX_LOCAL_IMAGE_EDIT_INPUTS
            })}
          </Text>
        </div>
      )}
      {isEditTabMissingImageToEdit && (
        <div className="px-3 py-2 border-r border-glyph-invert-main">
          <Text variant="sm" color="glyph-secondary">
            {t("image_project.image_to_edit_required.label")}
          </Text>
        </div>
      )}
      {isImageToEditSizeUnreadable && (
        <div className="px-3 py-2 border-r border-glyph-invert-main">
          <Text variant="sm" color="glyph-error">
            {t("image_project.image_to_edit_size_unreadable.label")}
          </Text>
        </div>
      )}
      {selectedModelNeedsInputImage && (
        <div className="px-3 py-2 border-r border-glyph-invert-main">
          <Text variant="sm" color="glyph-secondary">
            {t("image_project.input_image_required.label", {
              modelName: t(ModelSchemaMap[values.model].labelKey)
            })}
          </Text>
        </div>
      )}
      <div className="flex items-end justify-between gap-2 h-16 py-3 pl-3 pr-5 bg-surface-secondary border-t border-r border-glyph-invert-main backdrop-blur-[10px]">
        <div className="relative flex-1">
          <CloudRenderLockTooltip cloudRenderLockReason={cloudRenderLockReason}>
            <MainButton
              data-testid="image-project-generate-button"
              isDisabled={isGenerateDisabled}
              loading={isGeneratingImage}
              fullWidth
              type="button"
              onPress={handleGenerate}
            >
              {t("actions.generate_image.label")}
              {estimatedRenderCredits !== undefined && (
                <CreditCoin
                  count={estimatedRenderCredits}
                  isFree={estimatedRenderCredits === 0}
                  disabled={isGenerateDisabled}
                  marginLeft
                  color="glyph-primary"
                  icon="default"
                />
              )}
            </MainButton>
          </CloudRenderLockTooltip>
        </div>
      </div>
    </>
  );
};
