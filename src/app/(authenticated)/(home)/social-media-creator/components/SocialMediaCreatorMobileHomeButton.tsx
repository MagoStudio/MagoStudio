import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { ROUTES } from "@config/constants";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export const SocialMediaCreatorMobileHomeButton = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <div className="flex sm:hidden">
      <IconActionButton
        data-testid="social-media-creator-mobile-home"
        aria-label={t("social_media_creator.mobile.backToHome.label")}
        icon={<Icon iconSet="24" iconName="arrow-back" />}
        variant="transparent"
        onPress={() => router.push(ROUTES.HOME)}
      />
    </div>
  );
};
