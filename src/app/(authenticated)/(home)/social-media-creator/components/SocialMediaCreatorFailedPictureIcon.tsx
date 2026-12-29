import { Icon } from "@components/Icon";
import { useTranslation } from "react-i18next";

export const SocialMediaCreatorFailedPictureIcon: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div
      role="img"
      aria-label={t("social_media_creator.manual.changeCard.failed")}
      data-testid="short-chat-failed-picture-icon"
      className="absolute inset-0 flex items-center justify-center"
    >
      <Icon
        iconSet="16-filled"
        iconName="error"
        className="text-glyph-primary-on-pic"
      />
    </div>
  );
};
