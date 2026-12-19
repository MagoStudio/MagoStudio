import { VideoEngine } from "@models/video/types";

const MINIMAX_BACKEND_IMAGE_REFERENCE = /(?<!@)\bImage (\d+)\b/g;
const MINIMAX_BACKEND_AUDIO_REFERENCE = /(?<!@)\bAudio (\d+)\b/g;

export const restoreReferenceTagsInMinimaxPrompt = ({
  model,
  prompt
}: {
  model: string;
  prompt: string;
}): string =>
  model === VideoEngine.minimax_h3_local
    ? prompt.replace(/<Picture (\d+)>/gi, "@Image$1")
    : model === VideoEngine.minimax_h3_max
      ? prompt
          .replace(MINIMAX_BACKEND_IMAGE_REFERENCE, "@Image$1")
          .replace(MINIMAX_BACKEND_AUDIO_REFERENCE, "@Audio$1")
      : prompt;
