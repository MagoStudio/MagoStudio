import { Text } from "@components/Text";
import { useShorts } from "@domains/shorts/useShorts";
import { CreateProjectCardButton } from "@home/components/dashboard/CreateProjectCardButton";
import { ProjectCard } from "@home/components/dashboard/ProjectCard";
import { SocialMediaCreatorMobileHomeButton } from "@home/social-media-creator/components/SocialMediaCreatorMobileHomeButton";
import { SocialMediaCreatorShortCardButton } from "@home/social-media-creator/components/SocialMediaCreatorShortCardButton";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { useCreateStoryProject } from "../useCreateStoryProject";
import { buildSocialMediaCreatorProjectHref } from "../utils/buildSocialMediaCreatorProjectHref";

const SKELETON_COUNT = 8;

export const SocialMediaCreatorShortsCardGrid: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const createStoryProject = useCreateStoryProject();
  const { data: shorts = [], isLoading: isLoadingShorts } = useShorts();

  return (
    <>
      <div className="flex items-center gap-2">
        <SocialMediaCreatorMobileHomeButton />
        <Text component="h1" variant="xl" weight="semibold">
          {t("social_media_creator.title.label")}
        </Text>
      </div>
      <div className="w-full grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
        <CreateProjectCardButton
          onClick={() => createStoryProject()}
          data-testid="social-media-creator-projects-create-project"
        />
        {shorts.map((short) => (
          <SocialMediaCreatorShortCardButton
            key={short.project_id}
            short={short}
            onOpenShort={() =>
              router.push(
                buildSocialMediaCreatorProjectHref(
                  short.project_id,
                  short.local
                )
              )
            }
          />
        ))}
        {isLoadingShorts &&
          new Array(SKELETON_COUNT)
            .fill(0)
            .map((_, index) => (
              <ProjectCard
                key={`social-media-creator-short-card-skeleton-${index}`}
                isLoading={true}
              />
            ))}
      </div>
    </>
  );
};
