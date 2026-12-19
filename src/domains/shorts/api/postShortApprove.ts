import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalStory } from "../localStories";

export const postShortApprove = async (projectId: string): Promise<void> => {
  if (await isLocalStory(projectId)) {
    await getLocalDesktopApi().scriptProjects.story({
      action: "approve",
      projectId
    });
    return;
  }
  await backendApiClient.post(`/shorts/${projectId}/approve`);
};
