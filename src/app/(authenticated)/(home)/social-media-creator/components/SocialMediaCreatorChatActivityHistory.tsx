import { Text } from "@components/Text";
import { AgentActivityInHistory } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { useTranslation } from "react-i18next";

type Props = {
  finishedActivities: AgentActivityInHistory[];
};

export const SocialMediaCreatorChatActivityHistory: React.FC<Props> = ({
  finishedActivities
}) => {
  const { t } = useTranslation();
  if (finishedActivities.length === 0) return null;

  return (
    <div data-testid="batch-activity-log" className="flex flex-col gap-1">
      {finishedActivities.map((finishedActivity, logIndex) => (
        <Text
          key={`${finishedActivity.activity}-${logIndex}`}
          component="span"
          variant="md"
          color="glyph-tertiary"
        >
          {t(`social_media_creator.agentActivity.${finishedActivity.activity}`)}
        </Text>
      ))}
    </div>
  );
};
