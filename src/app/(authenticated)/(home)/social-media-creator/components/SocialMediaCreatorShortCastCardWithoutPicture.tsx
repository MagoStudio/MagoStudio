import { Text } from "@components/Text";
import { cn } from "@utils";

import { getChatPictureTileClassName } from "./getChatPictureTileClassName";
import { SocialMediaCreatorFailedPictureIcon } from "./SocialMediaCreatorFailedPictureIcon";

type Props = {
  castMemberName: string;
  hasPictureFailed: boolean;
};

export const SocialMediaCreatorShortCastCardWithoutPicture: React.FC<Props> = ({
  castMemberName,
  hasPictureFailed
}) => (
  <div
    data-testid="batch-chat-asset-card-without-picture"
    className="flex flex-col gap-1"
  >
    <div
      className={cn(
        "aspect-square",
        getChatPictureTileClassName({ hasPictureFailed })
      )}
    >
      {hasPictureFailed && <SocialMediaCreatorFailedPictureIcon />}
    </div>
    <Text
      component="span"
      variant="xs"
      color="glyph-secondary"
      whiteSpace="nowrap"
      overflow="hidden"
      textOverflow="ellipsis"
    >
      {castMemberName}
    </Text>
  </div>
);
