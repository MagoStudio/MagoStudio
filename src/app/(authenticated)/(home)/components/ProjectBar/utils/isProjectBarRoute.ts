import { ROUTES } from "@config/constants";
import { isGenerateVideoProjectPathname } from "@home/generate-video/utils/isGenerateVideoProjectPathname";

const PROJECT_BAR_ROUTES = [
  ROUTES.PROJECT,
  ROUTES.PROJECT_TIMELINE,
  ROUTES.SCRIPT_PROJECT
];

export const isProjectBarRoute = (pathname: string): boolean =>
  PROJECT_BAR_ROUTES.some((route) => pathname.startsWith(route)) ||
  isGenerateVideoProjectPathname(pathname);
