import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { ROUTES } from "@config/constants";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export const SocialMediaCreatorMobileBackButton = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <IconActionButton
      data-testid="social-media-creator-mobile-back"
      aria-label={t("social_media_creator.mobile.backToProjects.label")}
      icon={<Icon iconSet="24" iconName="arrow-back" />}
      variant="transparent"
      onPress={() => router.push(ROUTES.SOCIAL_MEDIA_CREATOR_PROJECTS)}
    />
  );
};
