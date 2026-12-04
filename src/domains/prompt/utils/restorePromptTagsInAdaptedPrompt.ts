import { VideoEngine } from "@models/video/types";

const MINIMAX_IMAGE_REFERENCE_TOKEN = /(?<!@)\bImage (\d+)\b/g;
const MINIMAX_VIDEO_REFERENCE_TOKEN = /(?<!@)\bVideo (\d+)\b/g;

export const restorePromptTagsInAdaptedPrompt = ({
  engine,
  adaptedPrompt
}: {
  engine: VideoEngine | string;
  adaptedPrompt: string;
}): string =>
  engine === VideoEngine.minimax_h3_max
    ? adaptedPrompt
        .replace(MINIMAX_IMAGE_REFERENCE_TOKEN, "@Image$1")
        .replace(MINIMAX_VIDEO_REFERENCE_TOKEN, "@Video$1")
    : adaptedPrompt;
