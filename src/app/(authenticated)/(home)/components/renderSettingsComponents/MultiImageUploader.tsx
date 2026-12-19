import { ControlLabel } from "@components/ControlLabel";
import { useIsReferenceImageUploading } from "@context/IsReferenceImageUploading";
import { useUploadReferenceImage } from "@domains/asset/useUploadReferenceImage";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { SourceImageType } from "@domains/renders/types";
import { parseSourceImageTypes } from "@domains/renders/utils/parseSourceImageTypes";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import {
  cn,
  getImageDimensions,
  getUploadErrorMessage,
  translateErrorMessage
} from "@utils";
import {
  getImageLimitErrorKey,
  IMAGE_UPLOAD_LIMITS
} from "@utils/image/imageUploadLimits";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import { ChangeEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import { ImageUploadSlot } from "./ImageUploadSlot";
import { RenderSettingComponentProps } from "./interface";
import {
  isSupportedReferenceImageOrAudioFile,
  REFERENCE_IMAGE_OR_AUDIO_ACCEPTED_FILE_TYPES
} from "./utils/referenceUploadFileTypes";
import { splitPickedReferenceFiles } from "./utils/splitPickedReferenceFiles";

const DEFAULT_MAX_SLOTS = 2;
const DEFAULT_ROLE: SourceImageType = "reference_frame";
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
  const { beginReferenceImageUpload, endReferenceImageUpload } =
    useIsReferenceImageUploading();
  const selectedProjectId = useSelectedProjectId();
  const { sourcesAtom } = useRenderSettingsAtoms();
  const sources = useAtomValue(sourcesAtom);
  const setSources = useSetAtom(sourcesAtom);
  const renderSettingsStore = useStore();
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [uploadErrors, setUploadErrors] = useState<{ [key: number]: string }>(
    {}
  );

  const { mutateAsync: uploadReferenceImage, uploadProgress } =
    useUploadReferenceImage();

  const role =
    parseSourceImageTypes(specificConfig?.sourceRoles)[0] ?? DEFAULT_ROLE;
  const maxSlots = specificConfig?.maxImageSlots ?? DEFAULT_MAX_SLOTS;
  const fillAllEmptySlots = specificConfig?.fillAllEmptySlots ?? false;
  const roleEntries = sources.filter((entry) => entry.type === role);
  const imageIds = roleEntries.map((entry) => entry.asset_id);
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

  const getFileLimitErrorMessage = async (
    file: File
  ): Promise<string | null> => {
    const hasCustomLimits =
      specificConfig?.maxFileSizeBytes ||
      specificConfig?.minDimension ||
      specificConfig?.maxDimension;
    if (!hasCustomLimits) return null;
    try {
      const { width, height } = await getImageDimensions(file);
      const limits = {
        maxFileSizeBytes:
          specificConfig.maxFileSizeBytes ??
          IMAGE_UPLOAD_LIMITS.maxFileSizeBytes,
        minDimension:
          specificConfig.minDimension ?? IMAGE_UPLOAD_LIMITS.minDimension,
        maxDimension:
          specificConfig.maxDimension ?? IMAGE_UPLOAD_LIMITS.maxDimension
      };
      const limitErrorKey = getImageLimitErrorKey(
        file,
        { width, height },
        limits
      );
      if (!limitErrorKey) return null;
      const overrideKey =
        limitErrorKey === "upload_button_image_input_too_small"
          ? specificConfig.errorKeyTooSmall
          : specificConfig.errorKeyTooBig;
      return translateErrorMessage(overrideKey || limitErrorKey, t);
    } catch (error) {
      console.error("Failed to read image dimensions:", error);
      return translateErrorMessage("upload_button_file_read_error", t);
    }
  };

  const handleSlotUpload =
    (_index: number) => async (e: ChangeEvent<HTMLInputElement>) => {
      const pickedFiles = Array.from(e.target.files ?? []);
      if (pickedFiles.length === 0 || !selectedProjectId) return;
      const { imageFiles: files, audioFiles } = splitPickedReferenceFiles({
        pickedFiles,
        isAudioIntakeOffered
      });
      if (audioFiles.length > 0) onAudioFilesPicked?.(audioFiles);
      if (files.length === 0) return;

      let currentSources = sources;
      let currentRoleCount = currentSources.filter(
        (entry) => entry.type === role
      ).length;

      beginReferenceImageUpload();
      try {
        for (const file of files) {
          if (currentRoleCount >= maxSlots) break;

          const slotIndex = currentRoleCount;

          const limitError = await getFileLimitErrorMessage(file);
          if (limitError !== null) {
            setUploadErrors((prev) => ({ ...prev, [slotIndex]: limitError }));
            continue;
          }

          setUploadingSlot(slotIndex);
          setUploadErrors((prev) => {
            const updated = { ...prev };
            delete updated[slotIndex];
            return updated;
          });

          try {
            const assetId = await uploadReferenceImage({
              file,
              selectedLayerId: selectedLayer?.id,
              projectId: selectedProjectId
            });

            if (!assetId) {
              setUploadErrors((prev) => ({
                ...prev,
                [slotIndex]: translateErrorMessage(
                  "upload_button_file_corrupted",
                  t
                )
              }));
              setUploadingSlot(null);
              continue;
            }

            currentSources = [
              ...renderSettingsStore.get(sourcesAtom),
              { asset_id: assetId, type: role }
            ];
            currentRoleCount += 1;
            setSources(currentSources);
            onValueChange?.(
              name,
              currentSources
                .filter((entry) => entry.type === role)
                .map((entry) => entry.asset_id)
            );
            setUploadingSlot(null);
          } catch (error) {
            console.error("Error uploading image:", error);
            setUploadErrors((prev) => ({
              ...prev,
              [slotIndex]: translateErrorMessage(
                getUploadErrorMessage(error),
                t
              )
            }));
            setUploadingSlot(null);
          }
        }
      } finally {
        endReferenceImageUpload();
      }
    };

  const handleImageDelete = (index: number) => {
    const entryToRemove = roleEntries[index];
    if (!entryToRemove) return;
    const nextSources = sources.filter((entry) => entry !== entryToRemove);
    setSources(nextSources);
    onValueChange?.(
      name,
      nextSources
        .filter((entry) => entry.type === role)
        .map((entry) => entry.asset_id)
    );
  };

  const handleClearError = (index: number) => {
    setUploadErrors((prev) => {
      const updated = { ...prev };
      delete updated[index];
      return updated;
    });
  };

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
            onUpload={handleSlotUpload(index)}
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
