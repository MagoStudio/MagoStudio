import { isSupportedReferenceAudioClipFile } from "@domains/asset/utils/isSupportedReferenceAudioClipFile";

export const splitPickedReferenceFiles = ({
  pickedFiles,
  isAudioIntakeOffered
}: {
  pickedFiles: File[];
  isAudioIntakeOffered: boolean;
}): { imageFiles: File[]; audioFiles: File[] } => {
  if (!isAudioIntakeOffered) return { imageFiles: pickedFiles, audioFiles: [] };
  return {
    imageFiles: pickedFiles.filter(
      (file) => !isSupportedReferenceAudioClipFile(file)
    ),
    audioFiles: pickedFiles.filter(isSupportedReferenceAudioClipFile)
  };
};
