import { restorePromptTagsInAdaptedPrompt } from "./restorePromptTagsInAdaptedPrompt";
import { stripReferenceTagsFromPrompt } from "./stripReferenceTagsFromPrompt";

export const formatAdaptedPrompt = (
  engine: string,
  adaptedPrompt: string,
  strip = false
) => {
  const prompt = restorePromptTagsInAdaptedPrompt({ engine, adaptedPrompt });
  return strip ? stripReferenceTagsFromPrompt(prompt) : prompt;
};
