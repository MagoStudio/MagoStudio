import { useImageAssets } from "@domains/asset/useImageAssets";
import { useMeasuredImageSize } from "@domains/asset/useMeasuredImageSize";
import { getAssetDimensions } from "@domains/asset/utils/getAssetDimensions";

export const useImageProjectImageToEditSize = ({
  imageToEditAssetId,
  isImageToEditSizeNeeded
}: {
  imageToEditAssetId: string | undefined;
  isImageToEditSizeNeeded: boolean;
}) => {
  const isImageToEditLookupEnabled =
    isImageToEditSizeNeeded && Boolean(imageToEditAssetId);
  const { data: imageToEditAssets, isLoading: isImageToEditAssetLoading } =
    useImageAssets({
      assetIds: imageToEditAssetId ? [imageToEditAssetId] : [],
      enabled: isImageToEditLookupEnabled
    });
  const imageToEditAsset = imageToEditAssets[0];
  const { width: storedWidth, height: storedHeight } = getAssetDimensions(
    imageToEditAsset?.asset.data
  );
  const storedImageToEditSize: [number, number] | undefined =
    storedWidth && storedHeight ? [storedWidth, storedHeight] : undefined;
  const { data: measuredImageToEditSize, isLoading: isImageToEditMeasuring } =
    useMeasuredImageSize({
      imageUrl: imageToEditAsset?.urlToUse,
      enabled:
        isImageToEditLookupEnabled &&
        Boolean(imageToEditAsset) &&
        !storedImageToEditSize
    });

  if (!isImageToEditLookupEnabled) {
    return {
      imageToEditSize: undefined,
      isImageToEditSizeLoading: false,
      isImageToEditSizeUnreadable: false
    };
  }

  const imageToEditSize = storedImageToEditSize ?? measuredImageToEditSize;
  const isImageToEditSizeLoading =
    isImageToEditAssetLoading || isImageToEditMeasuring;

  return {
    imageToEditSize,
    isImageToEditSizeLoading,
    isImageToEditSizeUnreadable: !isImageToEditSizeLoading && !imageToEditSize
  };
};
