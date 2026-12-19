import { resolveReferenceAudioClipUpload } from "./resolveReferenceAudioClipUpload";

export const isSupportedReferenceAudioClipFile = (file: {
  name: string;
  type: string;
}): boolean => resolveReferenceAudioClipUpload(file) !== undefined;
