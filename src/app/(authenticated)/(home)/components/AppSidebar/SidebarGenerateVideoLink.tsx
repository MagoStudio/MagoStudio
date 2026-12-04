import { SidebarLink } from "@components/SidebarLink";
import { ROUTES } from "@config/constants";
import { normalizeRoute } from "@domains/onboarding/utils/normalizeRoute";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

export const SidebarGenerateVideoLink: React.FC = () => {
  const { t } = useTranslation();
  const pathname = usePathname();

  const isOnAGenerateVideoPage = normalizeRoute(pathname ?? "").startsWith(
    normalizeRoute(ROUTES.GENERATE_VIDEO)
  );

  return (
    <ul className="flex flex-col gap-1 px-3">
      <li>
        <SidebarLink
          href={ROUTES.GENERATE_VIDEO_PROJECTS}
          isCurrentPage={isOnAGenerateVideoPage}
        >
          {t("generate_video_page.title.label")}
        </SidebarLink>
      </li>
    </ul>
  );
};
