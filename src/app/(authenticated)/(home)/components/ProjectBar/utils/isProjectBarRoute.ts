import { ROUTES } from "@config/constants";
import { isGenerateVideoProjectPathname } from "@home/generate-video/utils/isGenerateVideoProjectPathname";
import { isSocialMediaCreatorProjectPathname } from "@home/social-media-creator/utils/isSocialMediaCreatorProjectPathname";

const PROJECT_BAR_ROUTES = [
  ROUTES.PROJECT,
  ROUTES.PROJECT_TIMELINE,
  ROUTES.SCRIPT_PROJECT
];

export const isProjectBarRoute = (pathname: string): boolean =>
  PROJECT_BAR_ROUTES.some((route) => pathname.startsWith(route)) ||
  isGenerateVideoProjectPathname(pathname) ||
  isSocialMediaCreatorProjectPathname(pathname);
