import { backendApiClient } from "@/lib/backend-api-client";

export const postShortUpscale = async (projectId: string): Promise<void> => {
  await backendApiClient.post(`/shorts/${projectId}/upscale`);
};
