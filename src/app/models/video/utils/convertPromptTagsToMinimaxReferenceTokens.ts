export const convertPromptTagsToMinimaxReferenceTokens = (prompt: string) =>
  prompt
    .replace(/@image(\d+)\b/gi, "Image $1")
    .replace(/@video(\d+)\b/gi, "Video $1");
