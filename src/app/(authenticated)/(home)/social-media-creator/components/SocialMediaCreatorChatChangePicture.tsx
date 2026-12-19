import { AnimatedGradient } from "@components/AnimatedGradient";
import { Text } from "@components/Text";

import { SocialMediaCreatorOpenPictureButton } from "./SocialMediaCreatorOpenPictureButton";

type Props = {
  imageUrl: string | null;
  isBeingDrawn: boolean;
  label: string;
  pictureName: string;
  badge?: string;
  onOpen: () => void;
};

export const SocialMediaCreatorChatChangePicture: React.FC<Props> = ({
  imageUrl,
  isBeingDrawn,
  label,
  pictureName,
  badge,
  onOpen
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-glyph-invert-main bg-surface-primary">
      {isBeingDrawn && <AnimatedGradient />}
      {!isBeingDrawn && imageUrl && (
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
