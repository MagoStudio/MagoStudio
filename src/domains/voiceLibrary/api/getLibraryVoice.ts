import { LibraryVoice, LibraryVoiceSchema } from "@schemas/voiceLibrary";

import { backendApiClient } from "@/lib/backend-api-client";

export const getLibraryVoice = async (
  voiceAssetId: string
): Promise<LibraryVoice> => {
  const response = await backendApiClient.get(`/voices/${voiceAssetId}`);
  return LibraryVoiceSchema.parse(response.data);
};
