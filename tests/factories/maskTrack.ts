import { VideoEngine } from "@models/video/types";

import { AssetStatus } from "@/schemas/asset";
import { LayerType } from "@/schemas/layer";

import { createAsset } from "./asset";
import { createClip } from "./clip";
import { createLayer } from "./layer";

export function createMaskTrack(
  name: string,
  layerOrder: number,
  inputVideoLayerId: string
) {
  const asset = createAsset();
  asset.data.queue_status = AssetStatus.FINISHED;
  if (asset.data.data?.render_settings) {
    asset.data.data.render_settings.magov2 = {
      ...asset.data.data.render_settings.magov2,
      mago_engine: VideoEngine.v1_0_0_mask
    };
  }
  return createLayer({
    type: LayerType.RENDER,
    name,
    layer_order: layerOrder,
    clips: [
      createClip({
        asset,
        asset_id: asset.id,
        data: {
          render_settings: { magov2: { mago_engine: VideoEngine.v1_0_0_mask } },
          sources: { video: inputVideoLayerId }
        }
      })
    ]
  });
}
