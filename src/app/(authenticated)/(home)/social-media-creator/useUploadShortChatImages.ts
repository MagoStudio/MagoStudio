import { useUploadImageAsset } from "@domains/asset/useUploadImageAsset";
import { useUploadReferenceImage } from "@domains/asset/useUploadReferenceImage";

export const useUploadShortChatImages = (local = false) => {
  const { mutateAsync: importImage } = useUploadReferenceImage();
  const { mutateAsync: uploadImageAsset } = useUploadImageAsset();

  const uploadShortChatImages = ({
    shortId,
    imageFiles
  }: {
    shortId: string | undefined;
    imageFiles: File[];
  }): Promise<string[]> =>
    Promise.all(
      imageFiles.map(async (imageFile) => {
        const uploadedAssetId = await (local ? importImage : uploadImageAsset)({
          file: imageFile,
          projectId: shortId
        });
        if (!uploadedAssetId)
          throw new Error(`The image ${imageFile.name} did not upload`);
        return uploadedAssetId;
      })
    );

  return { uploadShortChatImages };
};
