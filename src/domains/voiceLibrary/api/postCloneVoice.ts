import { LibraryVoice, LibraryVoiceSchema } from "@schemas/voiceLibrary";

import { backendApiClient } from "@/lib/backend-api-client";

export const postCloneVoice = async ({
  voiceAssetId
}: {
  voiceAssetId: string;
}): Promise<LibraryVoice> => {
  const response = await backendApiClient.post(`/voices/${voiceAssetId}/clone`);
  return LibraryVoiceSchema.parse(response.data);
};
