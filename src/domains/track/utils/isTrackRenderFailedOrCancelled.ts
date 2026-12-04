import { AssetStatus } from "@schemas/asset";
import { Layer } from "@schemas/layer";

import { getTrackAssetData } from "./getTrackAssetData";

const RENDER_STATUSES_THAT_NEVER_PRODUCE_A_VIDEO = [
  AssetStatus.ERROR,
  AssetStatus.CANCELLED
];

export const isTrackRenderFailedOrCancelled = (
  track: Layer | undefined
): boolean => {
  const renderStatus = getTrackAssetData(track)?.queue_status;
  return (
    renderStatus !== undefined &&
    RENDER_STATUSES_THAT_NEVER_PRODUCE_A_VIDEO.includes(renderStatus)
  );
};
