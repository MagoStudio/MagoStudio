import { Short, ShortSchema } from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalStory } from "../localStories";

export const fetchShort = async (projectId: string): Promise<Short> => {
  if (await isLocalStory(projectId)) {
    return ShortSchema.parse(
      await getLocalDesktopApi().scriptProjects.story({
        action: "read",
        projectId
      })
    );
  }
  const response = await backendApiClient.get(`/shorts/${projectId}`);
  return ShortSchema.parse(response.data);
};
