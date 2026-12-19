import { Skeleton } from "@components/Skeleton";
import { Text } from "@components/Text";
import { cn } from "@utils";
import { useState } from "react";

import { useSteadySignedLink } from "../useSteadySignedLink";

type Props = {
  castMemberName: string;
  castMemberImageUrl: string;
  onOpenInFullWindow: () => void;
};

export const SocialMediaCreatorShortCastCard: React.FC<Props> = ({
  castMemberName,
  castMemberImageUrl,
  onOpenInFullWindow
}) => {
  const { steadySignedUrl, takeLatestLinkWhenSteadyLinkExpired } =
    useSteadySignedLink(castMemberImageUrl);
  const shownCastMemberImageUrl = steadySignedUrl ?? castMemberImageUrl;
  const [settledImageUrl, setSettledImageUrl] = useState<string | null>(null);
  const isCastMemberImageLoading = settledImageUrl !== shownCastMemberImageUrl;

  return (
    <div data-testid="batch-chat-asset-card" className="flex flex-col gap-1">
      <div className="relative aspect-square w-full">
        {isCastMemberImageLoading && (
          <Skeleton
            variant="rounded"
            tone="tile"
            className="absolute inset-0 size-full"
          />
        )}
        <img
          data-testid="batch-chat-asset-image"
          src={shownCastMemberImageUrl}
          alt={castMemberName}
          onClick={onOpenInFullWindow}
          onLoad={() => setSettledImageUrl(shownCastMemberImageUrl)}
          onError={() => {
            setSettledImageUrl(shownCastMemberImageUrl);
            takeLatestLinkWhenSteadyLinkExpired();
          }}
          className={cn(
            "aspect-square w-full cursor-zoom-in rounded-lg border border-glyph-invert-main object-cover",
            isCastMemberImageLoading && "opacity-0"
          )}
        />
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
};
