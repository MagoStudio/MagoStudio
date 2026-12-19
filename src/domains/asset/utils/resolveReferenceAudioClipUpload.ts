import { resolveVoiceUploadContentType } from "@domains/scriptProject/utils/resolveVoiceUploadContentType";

const FILE_EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/flac": "flac",
  "audio/ogg": "ogg"
};

export type ReferenceAudioClipUpload = {
  contentType: string;
  fileExtension: string;
};

export const resolveReferenceAudioClipUpload = (file: {
  name: string;
  type: string;
}): ReferenceAudioClipUpload | undefined => {
  const contentType = resolveVoiceUploadContentType(file);
  if (!contentType) return undefined;
  const fileExtension = FILE_EXTENSION_BY_CONTENT_TYPE[contentType];
  if (!fileExtension) return undefined;
  return { contentType, fileExtension };
};
