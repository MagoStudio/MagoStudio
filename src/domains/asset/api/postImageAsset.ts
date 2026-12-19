import { backendApiClient } from "@/lib/backend-api-client";

export interface ImageAssetCreationData {
  asset: {
    id: string;
    originalFileName: string;
    dimensions: {
      width: number;
      height: number;
    };
    extension: string;
  };
  s3_url: string;
  thumbnail_s3_url: string;
}

export interface UploadImageParams {
  originalFileName: string;
  dimensions: {
    width: number;
    height: number;
  };
  extension: string;
  projectId?: string;
  signal?: AbortSignal;
}

export const postImageAsset = async (
  params: UploadImageParams
): Promise<ImageAssetCreationData> => {
  const response = await backendApiClient.post<ImageAssetCreationData>(
    `/assets/image/upload`,
    {
      name: params.originalFileName,
      ext: params.extension,
      size: [params.dimensions.width, params.dimensions.height],
      ...(params.projectId && { project_id: params.projectId })
    },
    { signal: params.signal }
  );

  return response.data;
};
