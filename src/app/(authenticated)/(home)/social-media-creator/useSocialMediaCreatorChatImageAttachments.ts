import { ChatImage } from "@home/social-media-creator/components/SocialMediaCreatorChatImageThumbnails";
import { useState } from "react";

const SHORT_CHAT_MAX_ATTACHED_IMAGES = 4;

export type AttachedChatImage = ChatImage & { file: File };

export const useSocialMediaCreatorChatImageAttachments = () => {
  const [attachedImages, setAttachedImages] = useState<AttachedChatImage[]>([]);

  const attachImages = (files: File[]) =>
    setAttachedImages((current) =>
      [
        ...current,
        ...files.map((file) => ({
          imageId: crypto.randomUUID(),
          imageUrl: URL.createObjectURL(file),
          fileName: file.name,
          file
        }))
      ].slice(0, SHORT_CHAT_MAX_ATTACHED_IMAGES)
    );
  const removeAttachedImage = (imageId: string) =>
    setAttachedImages((current) =>
      current.filter((image) => image.imageId !== imageId)
    );
  const clearAttachedImages = () => setAttachedImages([]);
  const restoreAttachedImages = (images: AttachedChatImage[]) =>
    setAttachedImages(images);

  return {
    attachedImages,
    attachImages,
    removeAttachedImage,
    clearAttachedImages,
    restoreAttachedImages
  };
};
