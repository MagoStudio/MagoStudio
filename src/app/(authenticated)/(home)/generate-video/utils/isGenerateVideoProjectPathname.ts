import { ROUTES } from "@config/constants";
import { normalizeRoute } from "@domains/onboarding/utils/normalizeRoute";

export const isGenerateVideoProjectPathname = (pathname: string): boolean =>
  normalizeRoute(pathname) === normalizeRoute(ROUTES.GENERATE_VIDEO);
