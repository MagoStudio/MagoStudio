import { Text } from "@components/Text";
import { ShortStorySummary } from "@domains/socialMediaCreator/utils/shortStorySummary";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorTypedBulletList } from "./SocialMediaCreatorTypedBulletList";

type Props = {
  storySummary: ShortStorySummary;
  isStoryWrittenLive: boolean;
};

export const SocialMediaCreatorChatStoryCard: React.FC<Props> = ({
  storySummary,
  isStoryWrittenLive
}) => {
  const { t } = useTranslation();
  const storyFacts = [
    storySummary.characters.join(", "),
    storySummary.places.join(", "),
    storySummary.genre,
    storySummary.lengthS === null
      ? ""
      : t("social_media_creator.manual.story.length", {
          seconds: storySummary.lengthS
        })
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div data-testid="short-chat-story-card" className="flex flex-col gap-2">
      {storySummary.logline && (
        <Text
          component="p"
          variant="md"
          weight="semibold"
          color="glyph-primary"
        >
          {storySummary.logline}
        </Text>
      )}
      {storyFacts && (
        <Text component="p" variant="sm" color="glyph-secondary">
          {storyFacts}
        </Text>
      )}
      <SocialMediaCreatorTypedBulletList
        items={storySummary.beats}
        isTypedLive={isStoryWrittenLive}
      />
    </div>
  );
};
