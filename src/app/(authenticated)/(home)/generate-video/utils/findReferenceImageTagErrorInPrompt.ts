import { getImageTagSlots } from "@models/video/getImageTagSlots";

export type ReferenceImageTagError = {
  translationKey:
    | "generate_video_page.reference_images.tag_out_of_range"
    | "generate_video_page.reference_images.tag_without_image"
    | "generate_video_page.reference_images.image_without_tag";
  translationValues: Record<string, string | number>;
};

export const findReferenceImageTagErrorInPrompt = ({
  prompt,
  referenceImageAssetIds,
  maxReferenceImageCount
}: {
  prompt: string;
  referenceImageAssetIds: string[];
  maxReferenceImageCount: number;
}): ReferenceImageTagError | null => {
  const taggedSlots = getImageTagSlots(prompt);

  for (const slot of taggedSlots) {
    const slotNumber = Number(slot);
    const isSupportedSlot =
      String(slotNumber) === slot &&
      slotNumber >= 1 &&
      slotNumber <= maxReferenceImageCount;
    if (!isSupportedSlot) {
      return {
        translationKey: "generate_video_page.reference_images.tag_out_of_range",
        translationValues: {
          maxReferenceImageCount,
          slot
        }
      };
    }
    if (!referenceImageAssetIds[slotNumber - 1]) {
      return {
        translationKey:
          "generate_video_page.reference_images.tag_without_image",
        translationValues: { slot }
      };
    }
  }

  const firstUntaggedImageIndex = referenceImageAssetIds.findIndex(
    (assetId, index) => Boolean(assetId) && !taggedSlots.has(String(index + 1))
  );
  if (firstUntaggedImageIndex === -1) return null;

  return {
    translationKey: "generate_video_page.reference_images.image_without_tag",
    translationValues: { slot: firstUntaggedImageIndex + 1 }
  };
};
