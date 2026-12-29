import { Text } from "@components/Text";
import { cn } from "@utils";

import { getChatPictureTileClassName } from "./getChatPictureTileClassName";
import { SocialMediaCreatorFailedPictureIcon } from "./SocialMediaCreatorFailedPictureIcon";
import { SocialMediaCreatorOpenPictureButton } from "./SocialMediaCreatorOpenPictureButton";
import { SocialMediaCreatorPaintingGradient } from "./SocialMediaCreatorPaintingGradient";

type Props = {
  imageUrl: string | null;
  isBeingDrawn: boolean;
  hasPictureFailed?: boolean;
  label: string;
  pictureName: string;
  badge?: string;
  onOpen: () => void;
};

export const SocialMediaCreatorChatChangePicture: React.FC<Props> = ({
  imageUrl,
  isBeingDrawn,
  hasPictureFailed = false,
  label,
  pictureName,
  badge,
  onOpen
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <div
      className={cn(
        "aspect-square",
        getChatPictureTileClassName({ hasPictureFailed })
      )}
    >
      {isBeingDrawn && <SocialMediaCreatorPaintingGradient />}
      {hasPictureFailed && <SocialMediaCreatorFailedPictureIcon />}
      {!isBeingDrawn && !hasPictureFailed && imageUrl && (
        <SocialMediaCreatorOpenPictureButton
          pictureName={pictureName}
          className="size-full"
          onOpen={onOpen}
        >
          <img
            src={imageUrl}
            alt={pictureName}
            className="size-full object-cover"
          />
        </SocialMediaCreatorOpenPictureButton>
      )}
      {badge && (
        <Text
          component="span"
          variant="2xs"
          weight="semibold"
          color="glyph-primary-on-pic"
          className="pointer-events-none absolute bottom-1 left-1 rounded bg-surface-on-image px-1"
        >
          {badge}
        </Text>
      )}
    </div>
    <Text
      component="span"
      variant="xs"
      color="glyph-secondary"
      whiteSpace="nowrap"
      overflow="hidden"
      textOverflow="ellipsis"
    >
      {label}
    </Text>
  </div>
);
