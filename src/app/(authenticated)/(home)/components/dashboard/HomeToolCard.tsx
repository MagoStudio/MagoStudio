import { buildProjectsByTypeHref } from "@domains/project/utils/buildProjectsByTypeHref";
import { ProjectType } from "@schemas/scriptProject";
import { useTranslation } from "react-i18next";

import { HomeToolLinkCard } from "./HomeToolLinkCard";
import { ProjectTypeIcon } from "./ProjectTypeIcon";

type Props = {
  projectType: ProjectType;
};

export const HomeToolCard: React.FC<Props> = ({ projectType }) => {
  const { t } = useTranslation();

  return (
    <HomeToolLinkCard
      href={buildProjectsByTypeHref(projectType)}
      icon={<ProjectTypeIcon projectType={projectType} />}
      label={t(`project_types.${projectType}.label`)}
      description={t(`project_types.${projectType}.description`)}
    />
  );
};
