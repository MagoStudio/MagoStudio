import { ShortGate } from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalStory } from "../localStories";

export const postShortContinue = async ({
  projectId,
  gate
}: {
  projectId: string;
  gate: Exclude<ShortGate, "assets">;
}): Promise<void> => {
  if (await isLocalStory(projectId)) {
    await getLocalDesktopApi().scriptProjects.story({
      action: "continue",
      projectId
    });
    return;
  }
  await backendApiClient.post(`/shorts/${projectId}/continue`, { gate });
};
