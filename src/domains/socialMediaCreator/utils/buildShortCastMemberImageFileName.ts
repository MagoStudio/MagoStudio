import { sanitizeDownloadFilename } from "@hooks/files/utils/sanitizeDownloadFilename";

const IMAGE_EXTENSION_PATTERN = /\.(png|jpe?g|webp|gif|avif)$/i;
const FALLBACK_IMAGE_EXTENSION = "png";
const FALLBACK_CAST_MEMBER_FILE_NAME = "cast-member";

const readImageExtensionFromUrl = (imageUrl: string): string | null => {
  try {
    const imagePath = new URL(imageUrl).pathname;
    return IMAGE_EXTENSION_PATTERN.exec(imagePath)?.[1]?.toLowerCase() ?? null;
  } catch {
    return null;
  }
};

export const buildShortCastMemberImageFileName = ({
  castMemberName,
  castMemberImageUrl
}: {
  castMemberName: string;
  castMemberImageUrl: string;
}): string => {
  const safeCastMemberName =
    sanitizeDownloadFilename(castMemberName).trim() ||
    FALLBACK_CAST_MEMBER_FILE_NAME;
  const imageExtension =
    readImageExtensionFromUrl(castMemberImageUrl) ?? FALLBACK_IMAGE_EXTENSION;
  return `${safeCastMemberName}.${imageExtension}`;
};
