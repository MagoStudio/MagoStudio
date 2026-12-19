import { useMutation } from "@tanstack/react-query";

import { postReferenceAudioClip } from "../api/postReferenceAudioClip";
import { uploadAssetToS3 } from "../api/putAssetOnS3";
import { putReferenceAudioClipConfirmation } from "../api/putReferenceAudioClipConfirmation";
import { resolveReferenceAudioClipUpload } from "../utils/resolveReferenceAudioClipUpload";

const uploadReferenceAudioClip = async ({
  file,
  projectId,
  onClipReserved
}: {
  file: File;
  projectId: string;
  onClipReserved: (assetId: string) => void;
}): Promise<string> => {
  const upload = resolveReferenceAudioClipUpload(file);
  if (!upload) throw new Error(`Unsupported audio file: ${file.name}`);
  const reserved = await postReferenceAudioClip({
    fileName: file.name,
    fileExtension: upload.fileExtension,
    projectId
  });
  const assetId = reserved.asset.id;
  onClipReserved(assetId);
  await uploadAssetToS3({
    s3_url: reserved.s3_url,
    file,
    contentType: upload.contentType
  });
  await putReferenceAudioClipConfirmation(assetId);
  return assetId;
};

export const useUploadReferenceAudioClip = () =>
  useMutation({ mutationFn: uploadReferenceAudioClip });
