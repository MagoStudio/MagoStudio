export const convertPromptTagsToHappyWanReferenceTags = (prompt: string) =>
  prompt
    .replace(/@image(\d+)\b/gi, "Image $1")
    .replace(/@video(\d+)\b/gi, "Video $1")
    .replace(/@audio(\d+)\b/gi, "Audio $1");
