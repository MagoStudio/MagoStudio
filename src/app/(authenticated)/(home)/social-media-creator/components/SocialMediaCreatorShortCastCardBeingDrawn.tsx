import { Text } from "@components/Text";

import { SocialMediaCreatorPaintingGradient } from "./SocialMediaCreatorPaintingGradient";

type Props = {
  castMemberName: string;
};

export const SocialMediaCreatorShortCastCardBeingDrawn: React.FC<Props> = ({
  castMemberName
}) => (
  <div
    data-testid="batch-chat-asset-card-being-drawn"
    className="flex flex-col gap-1"
  >
    <div className="pointer-events-none relative aspect-square w-full overflow-hidden rounded-lg bg-surface-primary">
      <SocialMediaCreatorPaintingGradient />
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
