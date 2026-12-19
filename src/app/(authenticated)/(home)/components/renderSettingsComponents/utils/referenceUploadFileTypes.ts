import { isSupportedReferenceAudioClipFile } from "@domains/asset/utils/isSupportedReferenceAudioClipFile";
import { VOICE_SAMPLE_ACCEPTED_FILE_TYPES } from "@home/script-project/components/utils/voiceSampleAcceptedFileTypes";

export const SUPPORTED_REFERENCE_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png"
];

export const REFERENCE_IMAGE_ACCEPTED_FILE_TYPES =
  SUPPORTED_REFERENCE_IMAGE_MIME_TYPES.join(",");

export const REFERENCE_IMAGE_OR_AUDIO_ACCEPTED_FILE_TYPES = [
  ...SUPPORTED_REFERENCE_IMAGE_MIME_TYPES,
  ...VOICE_SAMPLE_ACCEPTED_FILE_TYPES,
  ".mp3",
  ".wav",
  ".m4a",
  ".flac",
  ".ogg"
].join(",");

export const isSupportedReferenceImageFile = (file: { type: string }) =>
  SUPPORTED_REFERENCE_IMAGE_MIME_TYPES.some((type) =>
    file.type.startsWith(type)
  );

export const isSupportedReferenceImageOrAudioFile = (file: {
  name: string;
  type: string;
}) =>
  isSupportedReferenceImageFile(file) ||
  isSupportedReferenceAudioClipFile(file);
