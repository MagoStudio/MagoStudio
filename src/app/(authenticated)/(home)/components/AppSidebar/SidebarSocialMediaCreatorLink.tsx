import { SidebarLink } from "@components/SidebarLink";
import { ROUTES } from "@config/constants";
import { normalizeRoute } from "@domains/onboarding/utils/normalizeRoute";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

export const SidebarSocialMediaCreatorLink: React.FC = () => {
  const { t } = useTranslation();
  const pathname = usePathname();

  const isOnTheSocialMediaCreatorPage = normalizeRoute(
    pathname ?? ""
  ).startsWith(normalizeRoute(ROUTES.SOCIAL_MEDIA_CREATOR));

  return (
    <SidebarLink
      href={ROUTES.SOCIAL_MEDIA_CREATOR_PROJECTS}
      isCurrentPage={isOnTheSocialMediaCreatorPage}
    >
      {t("social_media_creator.title.label")}
    </SidebarLink>
  );
};
