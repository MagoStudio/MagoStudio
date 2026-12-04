import { ROUTES } from "@config/constants";
import { ProjectType } from "@schemas/scriptProject";

import { buildScriptProjectHref } from "./buildScriptProjectHref";

const TIMELINE_PROJECT_ROUTE = "/project";

const buildProjectIdQuery = (projectId: string) =>
  `?projectId=${encodeURIComponent(projectId)}`;

export const buildProjectHrefForType = (
  projectId: string,
  projectType: ProjectType
): string => {
  if (projectType === "script_to_shots") {
    return buildScriptProjectHref(projectId);
  }
  if (projectType === "text_to_video") {
    return `${ROUTES.GENERATE_VIDEO}${buildProjectIdQuery(projectId)}`;
  }
  if (projectType === "image") {
    return `${ROUTES.IMAGE_PROJECT}${buildProjectIdQuery(projectId)}`;
  }
  return `${TIMELINE_PROJECT_ROUTE}${buildProjectIdQuery(projectId)}`;
};
