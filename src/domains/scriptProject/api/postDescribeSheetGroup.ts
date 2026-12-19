import { backendApiClient } from "@/lib/backend-api-client";

export type DescribeSheetGroupRequest = {
  projectId?: string;
  timelineId: string;
  token: string;
  /** Describes this specific version instead of the group's pinned/effective image. */
  assetId?: string;
  /** Replace an existing description. Omitted or false, the backend only fills a blank one;
   * the "Describe from image" button sets it so every click describes the image again. */
  shouldOverwrite?: boolean;
};

export const postDescribeSheetGroup = async ({
  timelineId,
  token,
  assetId,
  shouldOverwrite
}: DescribeSheetGroupRequest): Promise<void> => {
  await backendApiClient.post(
    `/timelines/${timelineId}/sheets/${encodeURIComponent(token)}/describe`,
    {
      ...(assetId ? { asset_id: assetId } : {}),
      ...(shouldOverwrite !== undefined ? { overwrite: shouldOverwrite } : {})
    }
  );
};
