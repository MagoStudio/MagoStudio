import { getImageTagSlots } from "./getImageTagSlots";

export const appendImageTagsToPrompt = (
  imageIds: string[],
  currentPrompt: string
): string | undefined => {
  const slots = getImageTagSlots(currentPrompt);
  let newPrompt = currentPrompt;
  imageIds.forEach((imageId, index) => {
    const tag = `@Image${index + 1}`;
    if (imageId && !slots.has(String(index + 1))) {
      newPrompt = newPrompt.trim() + ` ${tag}`;
    }
  });
  return newPrompt !== currentPrompt ? newPrompt.trim() : undefined;
};
