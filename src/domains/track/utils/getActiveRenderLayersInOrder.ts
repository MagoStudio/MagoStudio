import { Layer, LayerType } from "@schemas/layer";

export const getActiveRenderLayersInOrder = (layers: Layer[]): Layer[] =>
  layers
    .filter(
      (layer) =>
        layer.type.toLowerCase() === LayerType.RENDER.toLowerCase() &&
        layer.active
    )
    .sort((a, b) => a.layer_order - b.layer_order);
