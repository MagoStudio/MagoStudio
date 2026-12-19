import { backendApiClient } from "@/lib/backend-api-client";

export const putReferenceAudioClipConfirmation = async (
  assetId: string
): Promise<void> => {
  await backendApiClient.put("/assets/audio/upload", { asset_id: assetId });
};
