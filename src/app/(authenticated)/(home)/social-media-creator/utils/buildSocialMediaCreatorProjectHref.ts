import { ROUTES } from "@config/constants";

export const buildSocialMediaCreatorProjectHref = (
  projectId: string,
  local = false
) =>
  `${ROUTES.SOCIAL_MEDIA_CREATOR}?projectId=${projectId}${local ? "&origin=local" : "&origin=cloud"}`;
