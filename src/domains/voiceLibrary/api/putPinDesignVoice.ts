import { LibraryVoice, LibraryVoiceSchema } from "@schemas/voiceLibrary";

import { backendApiClient } from "@/lib/backend-api-client";

export const putPinDesignVoice = async ({
  voiceAssetId,
  versionAssetId,
  generatedVoiceId
}: {
  voiceAssetId: string;
  versionAssetId: string;
  generatedVoiceId: string;
}): Promise<LibraryVoice> => {
  const response = await backendApiClient.put(
    `/voices/${voiceAssetId}/design/pin`,
    {
      version_asset_id: versionAssetId,
      generated_voice_id: generatedVoiceId
    }
  );
  return LibraryVoiceSchema.parse(response.data);
};
