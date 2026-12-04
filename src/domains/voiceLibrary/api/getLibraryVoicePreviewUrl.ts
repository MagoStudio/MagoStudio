import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const LibraryVoicePreviewSchema = z.object({ url: z.string() });

export const getLibraryVoicePreviewUrl = async (
  voiceAssetId: string
): Promise<string> => {
  const response = await backendApiClient.get(
    `/voices/${voiceAssetId}/preview`
  );
  return LibraryVoicePreviewSchema.parse(response.data).url;
};
