import { ShortListItem, ShortListSchema } from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { isCloudAccountActive } from "@/platform/cloudAccount";
import { getLocalDesktopApi, isLocalApp } from "@/platform/localDesktop";

export const fetchShorts = async (): Promise<ShortListItem[]> => {
  const local = isLocalApp
    ? ShortListSchema.parse(
        await getLocalDesktopApi().scriptProjects.story({ action: "list" })
      ).map((item) => ({ ...item, local: true }))
    : [];
  if (!isCloudAccountActive()) return local;
  try {
    const response = await backendApiClient.get("/shorts");
    return [...local, ...ShortListSchema.parse(response.data)];
  } catch (error) {
    if (!local.length) throw error;
    console.error("Could not load cloud Stories", error);
    return local;
  }
};
