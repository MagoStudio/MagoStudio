import { VideoEngine } from "@models/video/types";

const NUMBERED_REFERENCE_TOKEN = /(?<!@)\b(Image|Video|Audio) (\d+)\b/g;

export const restorePromptTagsInAdaptedPrompt = ({
  engine,
  adaptedPrompt
}: {
  engine: VideoEngine | string;
  adaptedPrompt: string;
}): string =>
  engine === VideoEngine.minimax_h3_max || engine === VideoEngine.happy_wan
    ? adaptedPrompt.replace(NUMBERED_REFERENCE_TOKEN, "@$1$2")
    : adaptedPrompt;
