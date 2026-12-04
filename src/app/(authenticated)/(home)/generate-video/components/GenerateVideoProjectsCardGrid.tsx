import { Text } from "@components/Text";
import { useProjectList } from "@domains/project/useProjectList";
import { TEXT_TO_VIDEO_PROJECT_TYPE } from "@domains/scriptProject/constants";
import { buildProjectHrefForType } from "@domains/scriptProject/utils/buildProjectHrefForType";
import { CreateProjectCardButton } from "@home/components/dashboard/CreateProjectCardButton";
import { ProjectCard } from "@home/components/dashboard/ProjectCard";
import { useLoadNextPageWhileSentinelVisible } from "@home/projects/hooks/useLoadNextPageWhileSentinelVisible";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useIntersectionObserver } from "usehooks-ts";

import { useCreateTextToVideoProject } from "../hooks/useCreateTextToVideoProject";

import { GenerateVideoProjectCardButton } from "./GenerateVideoProjectCardButton";

const SKELETON_COUNT = 8;

export const GenerateVideoProjectsCardGrid: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { createTextToVideoProject, isCreatingTextToVideoProject } =
    useCreateTextToVideoProject();

  const {
    allItems: textToVideoProjects,
    isLoading,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    fetchNextPage
  } = useProjectList({ projectType: TEXT_TO_VIDEO_PROJECT_TYPE });

  const {
    ref: loadMoreSentinelRef,
    isIntersecting: isLoadMoreSentinelVisible
  } = useIntersectionObserver();
  useLoadNextPageWhileSentinelVisible({
    isLoadMoreSentinelVisible,
    hasNextPage,
    isFetchingAnyPage: isFetching,
    fetchNextPage
  });

  return (
    <>
      <Text component="h1" variant="xl" weight="semibold">
        {t("generate_video_page.title.label")}
      </Text>
      <div className="w-full grid grid-cols-4 items-start gap-6">
        <CreateProjectCardButton
          label={t("generate_video_page.projects.create_video.label")}
          disabled={isCreatingTextToVideoProject}
          onClick={() => void createTextToVideoProject()}
          data-testid="generate-video-projects-create-video"
        />
        {textToVideoProjects.map((textToVideoProject) => (
          <GenerateVideoProjectCardButton
            key={textToVideoProject.id}
            textToVideoProject={textToVideoProject}
            onClick={() =>
              router.push(
                buildProjectHrefForType(
                  textToVideoProject.id,
                  TEXT_TO_VIDEO_PROJECT_TYPE
                )
              )
            }
          />
        ))}
        {(isLoading || isFetchingNextPage) &&
          new Array(SKELETON_COUNT)
            .fill(0)
            .map((_, index) => (
              <ProjectCard
                key={`text-to-video-project-card-skeleton-${index}`}
                isLoading={true}
              />
            ))}
      </div>
      <div ref={loadMoreSentinelRef} className="h-px w-full" />
    </>
  );
};
