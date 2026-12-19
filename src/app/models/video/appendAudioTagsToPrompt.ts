import { getAudioTagSlots } from "./getAudioTagSlots";

export const removeClipFromAudioTags = (
  audioClipAssetIds: string[],
  removedAssetId: string,
  prompt: string
): string => {
  let nextSlot = 0;
  const slots = audioClipAssetIds.map((id) =>
    id === removedAssetId ? null : ++nextSlot
  );
  return prompt
    .replace(
      /([ \t]*)@audio(\d+)\b/gi,
      (match, spaces: string, slot: string) => {
        const replacement = slots[Number(slot) - 1];
        if (replacement === null) return "";
        if (replacement === undefined || replacement === Number(slot))
          return match;
        return spaces + "@Audio" + String(replacement);
      }
    )
    .trim();
};

export const appendAudioTagsToPrompt = (
  audioClipAssetIds: string[],
  currentPrompt: string
): string | undefined => {
  const taggedSlots = getAudioTagSlots(currentPrompt);
  let nextPrompt = currentPrompt;
  audioClipAssetIds.forEach((audioClipAssetId, index) => {
    const slot = String(index + 1);
    if (audioClipAssetId && !taggedSlots.has(slot)) {
      nextPrompt = `${nextPrompt.trim()} @Audio${slot}`;
    }
  });
  return nextPrompt !== currentPrompt ? nextPrompt.trim() : undefined;
};
