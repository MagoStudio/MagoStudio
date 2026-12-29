import { ProjectListItem } from "@domains/project/useProjectList";
import { pickProjectCoverImageUrl } from "@domains/project/utils/pickProjectCoverImageUrl";
import { resolveProjectPreviewUrl } from "@domains/project/utils/resolveProjectPreviewUrl";
import { ProjectCard } from "@home/components/dashboard/ProjectCard";
import { useTranslation } from "react-i18next";

import { isLocalApp } from "@/platform/localDesktop";

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  textToVideoProject: ProjectListItem;
};

export const GenerateVideoProjectCardButton: React.FC<Props> = ({
  textToVideoProject,
  ...buttonProps
}) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className="appearance-none bg-transparent border-none p-0 m-0 text-left"
      {...buttonProps}
    >
      <ProjectCard
        title={textToVideoProject.name}
        image={resolveProjectPreviewUrl(
          textToVideoProject.id,
          pickProjectCoverImageUrl(textToVideoProject)
        )}
        origin={isLocalApp ? textToVideoProject.origin : undefined}
        date={new Date(textToVideoProject.updated_at)}
        subtitle={t("generate_video_page.projects.videos_count.label", {
          count: textToVideoProject.total_renders
        })}
      />
    </button>
  );
};
