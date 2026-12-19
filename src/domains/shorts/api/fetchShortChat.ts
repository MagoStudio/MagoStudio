import { ShortChatMessage, ShortChatMessagesSchema } from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalStory } from "../localStories";

export const fetchShortChat = async (
  projectId: string
): Promise<ShortChatMessage[]> => {
  if (await isLocalStory(projectId)) {
    return ShortChatMessagesSchema.parse(
      await getLocalDesktopApi().scriptProjects.story({
        action: "chat",
        projectId
      })
    );
  }
  const response = await backendApiClient.get(`/shorts/${projectId}/chat`);
  return ShortChatMessagesSchema.parse(response.data);
};
