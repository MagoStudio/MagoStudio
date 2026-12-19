import { ROUTES } from "@config/constants";
import { normalizeRoute } from "@domains/onboarding/utils/normalizeRoute";

export const isSocialMediaCreatorProjectPathname = (pathname: string) =>
  normalizeRoute(pathname) === normalizeRoute(ROUTES.SOCIAL_MEDIA_CREATOR);
