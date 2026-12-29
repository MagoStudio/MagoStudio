import { AttachedChatImage } from "../useSocialMediaCreatorChatImageAttachments";

export const buildAttachedChatImage = (file: File): AttachedChatImage => ({
  imageId: crypto.randomUUID(),
  imageUrl: URL.createObjectURL(file),
  fileName: file.name,
  file
});
