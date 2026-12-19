const AT_SPELLED_REFERENCE_TAG = /@(image|video|audio)\d+\b/i;

const HAPPY_WAN_REFERENCE_PATTERN_BY_WORD = {
  Image: /(?<!@)\bImage (\d+)\b/g,
  Video: /(?<!@)\bVideo (\d+)\b/g,
  Audio: /(?<!@)\bAudio (\d+)\b/g
} as const;

const restoreAttachedReferences = (
  prompt: string,
  happyWanReferenceWord: keyof typeof HAPPY_WAN_REFERENCE_PATTERN_BY_WORD,
  attachedReferenceCount: number
) =>
  prompt.replace(
    HAPPY_WAN_REFERENCE_PATTERN_BY_WORD[happyWanReferenceWord],
    (happyWanReference, slot: string) => {
      const slotNumber = Number(slot);
      const isSlotOfAttachedReference =
        slotNumber >= 1 && slotNumber <= attachedReferenceCount;
      return isSlotOfAttachedReference
        ? `@${happyWanReferenceWord}${slot}`
        : happyWanReference;
    }
  );

export const restoreReferenceTagsInHappyWanPrompt = ({
  prompt,
  attachedReferenceImageCount,
  attachedReferenceVideoCount,
  attachedReferenceAudioClipCount
}: {
  prompt: string;
  attachedReferenceImageCount: number;
  attachedReferenceVideoCount: number;
  attachedReferenceAudioClipCount: number;
}): string => {
  const isPromptAlreadySpelledWithAtTags =
    AT_SPELLED_REFERENCE_TAG.test(prompt);
  if (isPromptAlreadySpelledWithAtTags) return prompt;

  const promptWithImageTags = restoreAttachedReferences(
    prompt,
    "Image",
    attachedReferenceImageCount
  );
  const promptWithVideoTags = restoreAttachedReferences(
    promptWithImageTags,
    "Video",
    attachedReferenceVideoCount
  );
  return restoreAttachedReferences(
    promptWithVideoTags,
    "Audio",
    attachedReferenceAudioClipCount
  );
};
