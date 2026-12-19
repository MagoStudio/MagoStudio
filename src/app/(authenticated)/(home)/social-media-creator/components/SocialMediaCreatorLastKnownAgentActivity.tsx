import { Text } from "@components/Text";
import { buildAgentActivityStatusLineTranslationKey } from "@domains/socialMediaCreator/utils/buildAgentActivityStatusLineTranslationKey";
import { ShownAgentActivity } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { useTranslation } from "react-i18next";

type Props = {
  activity: ShownAgentActivity;
  activityStartedAt: number | null;
  serverUnreachableSince: number;
};

export const SocialMediaCreatorLastKnownAgentActivity: React.FC<Props> = ({
  activity,
  activityStartedAt,
  serverUnreachableSince
}) => {
  const { t } = useTranslation();

  return (
    <Text
      component="span"
      variant="md"
      color="glyph-primary"
      data-testid="short-chat-last-known-activity"
    >
      {t(
        buildAgentActivityStatusLineTranslationKey({
          activity,
          activityElapsedMs:
            serverUnreachableSince -
            (activityStartedAt ?? serverUnreachableSince)
        })
      )}
    </Text>
  );
};
