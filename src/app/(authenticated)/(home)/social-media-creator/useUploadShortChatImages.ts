import { useUploadImageAsset } from "@domains/asset/useUploadImageAsset";
import { useUploadReferenceImage } from "@domains/asset/useUploadReferenceImage";
import { mapAllWithConcurrencyLimit } from "@home/social-media-creator/utils/mapAllWithConcurrencyLimit";
import { useRef } from "react";

const SHORT_CHAT_IMAGE_UPLOADS_RUNNING_AT_ONCE = 4;

type UploadedShortChatImage = {
  shortId: string | undefined;
  uploadedAssetId: string;
};

export const useUploadShortChatImages = (local = false) => {
  const { mutateAsync: importImage } = useUploadReferenceImage();
  const { mutateAsync: uploadImageAsset } = useUploadImageAsset();
  const uploadedShortChatImageByFile = useRef(
    new WeakMap<File, UploadedShortChatImage>()
  );

  const uploadShortChatImage = async ({
    shortId,
    imageFile
  }: {
    shortId: string | undefined;
    imageFile: File;
  }) => {
    const alreadyUploadedImage =
      uploadedShortChatImageByFile.current.get(imageFile);
    const wasAlreadyUploadedToThisShort =
      alreadyUploadedImage !== undefined &&
      alreadyUploadedImage.shortId === shortId;
    if (wasAlreadyUploadedToThisShort)
      return alreadyUploadedImage.uploadedAssetId;

    const uploadedAssetId = await (local ? importImage : uploadImageAsset)({
      file: imageFile,
      projectId: shortId
    });
    if (!uploadedAssetId)
      throw new Error(`The image ${imageFile.name} did not upload`);
    uploadedShortChatImageByFile.current.set(imageFile, {
      shortId,
      uploadedAssetId
    });
    return uploadedAssetId;
  };

  const uploadShortChatImages = ({
    shortId,
    imageFiles
  }: {
    shortId: string | undefined;
    imageFiles: File[];
  }): Promise<string[]> =>
    mapAllWithConcurrencyLimit({
      items: imageFiles,
      concurrencyLimit: SHORT_CHAT_IMAGE_UPLOADS_RUNNING_AT_ONCE,
      mapItem: (imageFile) => uploadShortChatImage({ shortId, imageFile })
    });

  return { uploadShortChatImages };
};
