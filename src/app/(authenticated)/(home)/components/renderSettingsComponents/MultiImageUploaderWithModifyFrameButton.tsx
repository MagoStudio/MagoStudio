import { ControlLabel } from "@components/ControlLabel";
import { useTranslation } from "react-i18next";

import { useReferenceImageSlots } from "./hooks/useReferenceImageSlots";
import { ImageUploadSlot } from "./ImageUploadSlot";
import { RenderSettingComponentProps } from "./interface";
import { StylizeFrameButton } from "./StylizeFrameButton";

export const MultiImageUploaderWithModifyFrameButton: React.FC<
  RenderSettingComponentProps<string[] | undefined>
> = ({
  name,
  label,
  ariaLabel,
  tooltip,
  isDisabled,
  selectedLayer,
  onValueChange,
  specificConfig
}) => {
  const { t } = useTranslation();
  const {
    imageIds,
    maxSlots,
    uploadingSlot,
    uploadProgress,
    uploadErrors,
    handleSlotUpload,
    handleImageDelete,
    handleClearError
  } = useReferenceImageSlots({
    name,
    selectedLayer,
    onValueChange,
    specificConfig
  });

  const hasReferenceImages = imageIds.length > 0;
  const isReferenceImageBudgetLeft = imageIds.length < maxSlots;
  const uploadingImageCount = uploadingSlot === null ? 0 : 1;
  const canModifiedFrameBeAdded =
    imageIds.length + uploadingImageCount < maxSlots;

  const renderImageSlot = (imageId: string | undefined, index: number) => (
    <ImageUploadSlot
      key={`slot-${index}`}
      assetId={imageId}
      ariaLabel={t("image_upload_slot.ariaLabel", {
        label: ariaLabel,
        number: index + 1
      })}
      onUpload={handleSlotUpload}
      onDelete={() => handleImageDelete(index)}
      isDisabled={isDisabled}
      uploadProgress={uploadingSlot === index ? uploadProgress : undefined}
      uploadError={uploadErrors[index]}
      onClearError={() => handleClearError(index)}
      fluidWidth
      allowMultiple
    />
  );

  return (
    <div
      className="group flex flex-col gap-1"
      role="group"
      aria-label={ariaLabel}
    >
      <ControlLabel
        label={label}
        labelColor="glyph-tertiary"
        tooltip={tooltip}
      />
      <div className="flex flex-col gap-2">
        {hasReferenceImages && (
          <div className="grid grid-cols-3 gap-2 min-w-0">
            {imageIds.map(renderImageSlot)}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 min-w-0">
          <div className="h-[84px] min-w-0">
            <StylizeFrameButton
              isDisabled={isDisabled || !canModifiedFrameBeAdded}
            />
          </div>
          {isReferenceImageBudgetLeft &&
            renderImageSlot(undefined, imageIds.length)}
        </div>
      </div>
    </div>
  );
};
