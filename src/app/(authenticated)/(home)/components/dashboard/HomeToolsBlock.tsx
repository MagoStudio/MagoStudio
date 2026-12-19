import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { ROUTES } from "@config/constants";
import { PROJECT_TYPES_IN_NAVIGATION_ORDER } from "@domains/project/constants";
import { useTranslation } from "react-i18next";

import { HomeToolCard } from "./HomeToolCard";
import { HomeToolLinkCard } from "./HomeToolLinkCard";

export const HomeToolsBlock: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t("home_tools.title.label")}
      className="@container relative flex w-full flex-col rounded-3xl bg-element-additional-active-transparent p-5 sm:p-8 text-glyph-primary shadow-glassmorphism backdrop-blur-md"
    >
      <Text component="h4">{t("home_tools.title.label")}</Text>
      <ul className="mt-5 sm:mt-8 grid flex-1 auto-rows-fr grid-cols-1 gap-3 sm:gap-6 @xl:grid-cols-2 @5xl:grid-cols-4">
        <li>
          <HomeToolLinkCard
            href={ROUTES.SOCIAL_MEDIA_CREATOR_PROJECTS}
            icon={<Icon iconSet="24" iconName="ai-render" />}
            label={t("social_media_creator.title.label")}
            description={t("social_media_creator.home_card.description")}
          />
        </li>
        {PROJECT_TYPES_IN_NAVIGATION_ORDER.map((projectType) => (
          <li key={projectType}>
            <HomeToolCard projectType={projectType} />
          </li>
        ))}
        <li>
          <HomeToolLinkCard
            href={ROUTES.GENERATE_VIDEO_PROJECTS}
            icon={<Icon iconSet="24" iconName="ai-render" />}
            label={t("generate_video_page.title.label")}
            description={t("generate_video_page.home_card.description")}
          />
        </li>
      </ul>
    </section>
  );
};
