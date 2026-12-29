import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";

type Props = {
  onGoToNewMessages: () => void;
};

export const SocialMediaCreatorNewMessagesButton: React.FC<Props> = ({
  onGoToNewMessages
}) => {
  const { t } = useTranslation();

  return (
    <GhostButton
      data-testid="short-chat-new-messages"
      className={cn(
        chatButtonSizeClassName,
        getChatGlassButtonClassName({ isMainAction: false }),
        "rounded-full backdrop-blur-2xl"
      )}
      endIcon={<Icon iconSet="16" iconName="chevron-down" />}
      onPress={onGoToNewMessages}
    >
      {t("social_media_creator.batch.newMessages.label")}
    </GhostButton>
  );
};
