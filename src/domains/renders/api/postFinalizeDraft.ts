import { backendApiClient } from "@/lib/backend-api-client";

export const postFinalizeDraft = async ({
  draftAssetId,
  destinationRenderTrackId,
  finalResolution
}: {
  draftAssetId: string;
  destinationRenderTrackId: string;
  finalResolution: string;
}): Promise<{ asset_id: string }> => {
  const response = await backendApiClient.post(
    `/assets/${draftAssetId}/finalize_draft`,
    {
      parent_layer_id: destinationRenderTrackId,
      resolution: finalResolution
    },
    { shouldFailWhenOffline: true }
  );
  return response.data;
};
