import {
  PostedShortChatMessage,
  PostedShortChatMessageSchema
} from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalStory } from "../localStories";

export const postShortChatMessage = async (
  projectId: string,
  { message, assetIds }: { message: string; assetIds: string[] }
): Promise<PostedShortChatMessage> => {
  if (await isLocalStory(projectId)) {
    return PostedShortChatMessageSchema.parse(
      await getLocalDesktopApi().scriptProjects.story({
        action: "message",
        projectId,
        message,
        assetIds
      })
    );
  }
  const response = await backendApiClient.post(`/shorts/${projectId}/chat`, {
    message,
    ...(assetIds.length > 0 ? { asset_ids: assetIds } : {})
  });
  return PostedShortChatMessageSchema.parse(response.data);
};
