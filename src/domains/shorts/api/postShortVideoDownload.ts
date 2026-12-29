import { backendApiClient } from "@/lib/backend-api-client";

export const postShortVideoDownload = async ({
  projectId,
  assetId
}: {
  projectId: string;
  assetId: string;
}): Promise<void> => {
  await backendApiClient.post(
    `/shorts/${projectId}/videos/${assetId}/download`
  );
};
