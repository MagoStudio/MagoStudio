import { getAudioTagSlots } from "@models/video/getAudioTagSlots";

export type ReferenceAudioTagError = {
  translationKey:
    | "generate_video_page.reference_audio.tag_out_of_range"
    | "generate_video_page.reference_audio.tag_without_clip"
    | "generate_video_page.reference_audio.clip_without_tag";
  translationValues: Record<string, string | number>;
};

export const findReferenceAudioTagErrorInPrompt = ({
  prompt,
  referenceAudioAssetIds,
  maxReferenceAudioClipCount
}: {
  prompt: string;
  referenceAudioAssetIds: string[];
  maxReferenceAudioClipCount: number;
}): ReferenceAudioTagError | null => {
  const taggedSlots = getAudioTagSlots(prompt);

  for (const slot of taggedSlots) {
    const slotNumber = Number(slot);
    const isSupportedSlot =
      String(slotNumber) === slot &&
      slotNumber >= 1 &&
      slotNumber <= maxReferenceAudioClipCount;
    if (!isSupportedSlot) {
      return {
        translationKey: "generate_video_page.reference_audio.tag_out_of_range",
        translationValues: { maxReferenceAudioClipCount, slot }
      };
    }
    if (!referenceAudioAssetIds[slotNumber - 1]) {
      return {
        translationKey: "generate_video_page.reference_audio.tag_without_clip",
        translationValues: { slot }
      };
    }
  }

  const firstUntaggedClipIndex = referenceAudioAssetIds.findIndex(
    (assetId, index) => Boolean(assetId) && !taggedSlots.has(String(index + 1))
  );
  if (firstUntaggedClipIndex === -1) return null;

  return {
    translationKey: "generate_video_page.reference_audio.clip_without_tag",
    translationValues: { slot: firstUntaggedClipIndex + 1 }
  };
};
