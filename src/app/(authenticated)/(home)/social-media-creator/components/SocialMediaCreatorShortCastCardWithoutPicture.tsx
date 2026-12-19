import { Icon } from "@components/Icon";
import { Text } from "@components/Text";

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
    <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-glyph-invert-main bg-surface-primary">
      {hasPictureFailed && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Icon
            iconSet="16-filled"
            iconName="error"
            className="text-glyph-error"
          />
        </div>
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
      {castMemberName}
    </Text>
  </div>
);
