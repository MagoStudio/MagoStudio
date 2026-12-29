import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

type Props = {
  message: string;
  onClose: () => void;
};

export const SocialMediaCreatorChatWarning: React.FC<Props> = ({
  message,
  onClose
}) => {
  const { t } = useTranslation();

  return (
    <div
      data-testid="social-media-creator-chat-warning"
      className="shrink-0 pb-2"
    >
      <div
        role="alert"
        className="flex items-center gap-1.5 rounded-lg bg-element-primary-on-pic pr-1 pl-2 text-glyph-invert-main/70"
      >
        <Icon iconSet="16-filled" iconName="warning" className="shrink-0" />
        <Text
          component="div"
          variant="sm"
          color="inherit"
          lineHeight="compact"
          className="min-w-0 flex-1 py-2"
        >
          {message}
        </Text>
        <IconActionButton
          aria-label={t("actions.dismiss.label")}
          icon={<Icon iconSet="16" iconName="cross" />}
          size="xs"
          onPress={onClose}
          className="shrink-0 text-glyph-invert-main/70 data-[hovered]:text-glyph-invert-main data-[pressed]:text-glyph-invert-main"
        />
      </div>
    </div>
  );
};
