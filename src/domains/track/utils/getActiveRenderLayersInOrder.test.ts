import { Layer, LayerType } from "@schemas/layer";
import { describe, expect, it } from "vitest";

import { getActiveRenderLayersInOrder } from "./getActiveRenderLayersInOrder";

const layer = (overrides: Partial<Layer>): Layer =>
  ({
    id: "layer",
    type: LayerType.RENDER,
    active: true,
    layer_order: 1,
    ...overrides
  }) as Layer;

describe("getActiveRenderLayersInOrder", () => {
  it("keeps active Render Tracks, ordered by layer order", () => {
    expect(
      getActiveRenderLayersInOrder([
        layer({ id: "second", layer_order: 2 }),
        layer({ id: "image", type: LayerType.IMAGE, layer_order: 0 }),
        layer({ id: "inactive", active: false, layer_order: 3 }),
        layer({ id: "first", layer_order: 1 })
      ]).map((renderLayer) => renderLayer.id)
    ).toEqual(["first", "second"]);
  });

  it("gives nothing for an empty Shot", () => {
    expect(getActiveRenderLayersInOrder([])).toEqual([]);
  });
});
