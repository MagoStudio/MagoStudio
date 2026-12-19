import { getLocalDesktopApi } from "@/platform/localDesktop";

import {
  CloudApi,
  ensureCloudImageAsset,
  MirrorProgress
} from "./mirrorService";

export const resolveCloudProjectImage = async (
  api: CloudApi,
  projectId: string,
  assetId: string,
  onProgress?: MirrorProgress
) => {
  const asset = await getLocalDesktopApi().assets.get(assetId);
  if (!asset || asset.data.cloudMirror) return { cloudAssetId: assetId };
  return {
    localAssetId: assetId,
    cloudAssetId: await ensureCloudImageAsset(
      api,
      assetId,
      projectId,
      onProgress
    )
  };
};
