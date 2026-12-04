import { LibraryVoice, LibraryVoiceSchema } from "@schemas/voiceLibrary";

import { backendApiClient } from "@/lib/backend-api-client";

export const putVoiceConsent = async ({
  voiceAssetId
}: {
  voiceAssetId: string;
}): Promise<LibraryVoice> => {
  const response = await backendApiClient.put(`/voices/${voiceAssetId}`, {
    consent: true
  });
  return LibraryVoiceSchema.parse(response.data);
};
