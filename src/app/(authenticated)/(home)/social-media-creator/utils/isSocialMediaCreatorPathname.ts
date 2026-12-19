import { ROUTES } from "@config/constants";
import { normalizeRoute } from "@domains/onboarding/utils/normalizeRoute";

export const isSocialMediaCreatorPathname = (pathname: string) =>
  normalizeRoute(pathname).startsWith(
    normalizeRoute(ROUTES.SOCIAL_MEDIA_CREATOR)
  );
