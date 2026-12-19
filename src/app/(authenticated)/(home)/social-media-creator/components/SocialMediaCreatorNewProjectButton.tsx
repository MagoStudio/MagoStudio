import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useTranslation } from "react-i18next";

import { useCreateStoryProject } from "../useCreateStoryProject";

export const SocialMediaCreatorNewProjectButton = () => {
  const { t } = useTranslation();
  const createStoryProject = useCreateStoryProject();
  const isAlreadyOnNewProject = useSelectedProjectId() === undefined;
  if (isAlreadyOnNewProject) return null;

  const newProjectLabel = t("social_media_creator.newProject.label");

  return (
    <IconActionButton
      data-testid="social-media-creator-new-project"
      aria-label={newProjectLabel}
      title={newProjectLabel}
      icon={<Icon iconSet="16" iconName="plus" />}
      variant="primary"
      onPress={() => createStoryProject()}
    />
  );
};
