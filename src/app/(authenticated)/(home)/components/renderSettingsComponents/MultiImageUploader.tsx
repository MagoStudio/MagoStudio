import { ControlLabel } from "@components/ControlLabel";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

import { useReferenceImageSlots } from "./hooks/useReferenceImageSlots";
import { ImageUploadSlot } from "./ImageUploadSlot";
import { RenderSettingComponentProps } from "./interface";
import {
  isSupportedReferenceImageOrAudioFile,
  REFERENCE_IMAGE_OR_AUDIO_ACCEPTED_FILE_TYPES
} from "./utils/referenceUploadFileTypes";

const DEFAULT_SLOT_COLUMN_COUNT = 3;
const GRID_COLUMNS_CLASS_BY_COUNT: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3"
};

type Props = RenderSettingComponentProps<string[] | undefined> & {
  onAudioFilesPicked?: (audioFiles: File[]) => void;
};

export const MultiImageUploader: React.FC<Props> = ({
  name,
  label,
  ariaLabel,
  tooltip,
  isDisabled,
  selectedLayer,
  onValueChange,
  specificConfig,
  onAudioFilesPicked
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
    specificConfig,
    onAudioFilesPicked
  });

  const fillAllEmptySlots = specificConfig?.fillAllEmptySlots ?? false;
  const isAudioIntakeOffered = onAudioFilesPicked !== undefined;
  const emptySlotCount = fillAllEmptySlots
    ? Math.max(0, maxSlots - imageIds.length)
    : imageIds.length < maxSlots || isAudioIntakeOffered
      ? 1
      : 0;
  const isEmptyUploadTileAloneInGrid =
    imageIds.length === 0 && emptySlotCount === 1;
  const configuredSlotGridColumnsClass =
    GRID_COLUMNS_CLASS_BY_COUNT[
      specificConfig?.slotColumnCount ?? DEFAULT_SLOT_COLUMN_COUNT
    ] ?? GRID_COLUMNS_CLASS_BY_COUNT[DEFAULT_SLOT_COLUMN_COUNT];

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
      <div
        className={cn(
          "grid gap-2 min-w-0",
          isEmptyUploadTileAloneInGrid
            ? GRID_COLUMNS_CLASS_BY_COUNT[1]
            : configuredSlotGridColumnsClass
        )}
      >
        {[
          ...imageIds,
          ...Array.from({ length: emptySlotCount }, () => undefined)
        ].map((imageId, index) => (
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
            uploadProgress={
              uploadingSlot === index ? uploadProgress : undefined
            }
            uploadError={uploadErrors[index]}
            onClearError={() => handleClearError(index)}
            centerLabel={t("actions.upload_image.label")}
            fluidWidth
            allowMultiple
            {...(isAudioIntakeOffered && {
              acceptedFileTypes: REFERENCE_IMAGE_OR_AUDIO_ACCEPTED_FILE_TYPES,
              isFileAccepted: isSupportedReferenceImageOrAudioFile
            })}
          />
        ))}
      </div>
    </div>
  );
};
