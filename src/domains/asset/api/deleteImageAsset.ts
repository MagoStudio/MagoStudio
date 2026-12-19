import { backendApiClient } from "@/lib/backend-api-client";

export const deleteImageAsset = async ({
  assetId
}: {
  assetId: string;
}): Promise<void> => {
  await backendApiClient.delete(`/assets/${assetId}`);
};
