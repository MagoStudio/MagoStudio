import { useImageAssets } from "@domains/asset/useImageAssets";
import { SourceImage } from "@domains/renders/types";
import { referenceFrameAssetIdsFromSources } from "@models/video/referenceFrameAssetIdsFromSources";

export const useReferenceFrameImageSizes = (
  sources: SourceImage[]
): ([number, number] | null)[] => {
  const referenceFrameAssetIds = referenceFrameAssetIdsFromSources(sources);
  const { data: referenceFrameImages } = useImageAssets({
    assetIds: referenceFrameAssetIds
  });

  return referenceFrameAssetIds.map(
    (assetId) =>
      referenceFrameImages.find((image) => image.asset.id === assetId)?.asset
        .data.size ?? null
  );
};
