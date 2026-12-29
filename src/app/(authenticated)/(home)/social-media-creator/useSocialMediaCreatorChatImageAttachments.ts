import { ChatImage } from "@home/social-media-creator/components/SocialMediaCreatorChatImageThumbnails";
import { useMountEffect } from "@hooks/useMountEffect";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const SHORT_CHAT_MAX_ATTACHED_IMAGES = 20;

export type AttachedChatImage = ChatImage & { file: File };

export const useSocialMediaCreatorChatImageAttachments = ({
  onImageLimitWarning
}: {
  onImageLimitWarning: (warningMessage: string) => void;
}) => {
  const { t } = useTranslation();
  const [attachedImages, setAttachedImages] = useState<AttachedChatImage[]>([]);
  const createdPreviewUrls = useRef(new Set<string>());

  useMountEffect(() => () => {
    createdPreviewUrls.current.forEach((previewUrl) =>
      URL.revokeObjectURL(previewUrl)
    );
    createdPreviewUrls.current.clear();
  });

  const createPreviewUrl = (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    createdPreviewUrls.current.add(previewUrl);
    return previewUrl;
  };

  const releasePreviewUrl = (previewUrl: string) => {
    URL.revokeObjectURL(previewUrl);
    createdPreviewUrls.current.delete(previewUrl);
  };

  const hasReachedAttachedImageLimit =
    attachedImages.length >= SHORT_CHAT_MAX_ATTACHED_IMAGES;

  const warnThatImageLimitIsReached = () =>
    onImageLimitWarning(
      t("social_media_creator.batch.attachedImageLimitAlreadyReached", {
        maxAttachedImageCount: SHORT_CHAT_MAX_ATTACHED_IMAGES
      })
    );

  const attachImages = (files: File[]) => {
    const freeImageSlotCount = Math.max(
      0,
      SHORT_CHAT_MAX_ATTACHED_IMAGES - attachedImages.length
    );
    const keptFiles = files.slice(0, freeImageSlotCount);
    const droppedFileCount = files.length - keptFiles.length;
    if (droppedFileCount > 0)
      onImageLimitWarning(
        t("social_media_creator.batch.attachedImageLimitReached", {
          count: droppedFileCount,
          maxAttachedImageCount: SHORT_CHAT_MAX_ATTACHED_IMAGES
        })
      );
    setAttachedImages([
      ...attachedImages,
      ...keptFiles.map((file) => ({
        imageId: crypto.randomUUID(),
        imageUrl: createPreviewUrl(file),
        fileName: file.name,
        file
      }))
    ]);
  };
  const removeAttachedImage = (imageId: string) => {
    const removedImage = attachedImages.find(
      (image) => image.imageId === imageId
    );
    if (removedImage) releasePreviewUrl(removedImage.imageUrl);
    setAttachedImages(
      attachedImages.filter((image) => image.imageId !== imageId)
    );
  };
  const removeAllAttachedImages = () => {
    attachedImages.forEach((image) => releasePreviewUrl(image.imageUrl));
    setAttachedImages([]);
  };
  const clearAttachedImages = () => setAttachedImages([]);
  const restoreAttachedImages = (images: AttachedChatImage[]) =>
    setAttachedImages(images);

  return {
    attachedImages,
    hasReachedAttachedImageLimit,
    warnThatImageLimitIsReached,
    attachImages,
    removeAttachedImage,
    removeAllAttachedImages,
    clearAttachedImages,
    restoreAttachedImages
  };
};
