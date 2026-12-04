import { ControlLabel } from "@components/ControlLabel";
import { FileDropZone } from "@components/FileDropZone";
import { ImageThumbnail } from "@components/ImageThumbnail";
import { useImageAssets } from "@domains/asset/useImageAssets";
import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

const SET_IMAGE_TO_EDIT_OPTIONS = { shouldValidate: true } as const;

export const ImageToEditPrototypeSlot: React.FC = () => {
  const { t } = useTranslation();
  const { setValue } = useFormContext<Img2ImgType>();
  const imageToEditAssetId = useWatch<Img2ImgType, "uploadedImageId">({
    name: "uploadedImageId"
  });
  const imageToEditAssetIds = imageToEditAssetId ? [imageToEditAssetId] : [];
  const { data: imageToEditAssets } = useImageAssets({
    assetIds: imageToEditAssetIds
  });
  const imageToEditAsset = imageToEditAssets[0];

  return (
    <div className="flex flex-col gap-4">
      <ControlLabel
        labelColor="glyph-tertiary"
        label={t("image_project.image_to_edit.label")}
        tooltip={t("image_project.image_to_edit.tooltip")}
      />
      {imageToEditAsset ? (
        <ImageThumbnail
          src={imageToEditAsset.urlToUse}
          name={imageToEditAsset.asset.name}
          alt={imageToEditAsset.asset.name}
          onDelete={() =>
            setValue("uploadedImageId", undefined, SET_IMAGE_TO_EDIT_OPTIONS)
          }
          classNames={{
            root: "!aspect-auto h-[200px] w-full !flex-none"
          }}
        />
      ) : (
        <FileDropZone
          text={t("image_project.image_to_edit.upload_text")}
          maxFileUpload={1}
          value={imageToEditAssetIds}
          onChange={(uploadedAssetIds) =>
            setValue(
              "uploadedImageId",
              uploadedAssetIds[0],
              SET_IMAGE_TO_EDIT_OPTIONS
            )
          }
        />
      )}
    </div>
  );
};
