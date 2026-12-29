import { RENDER_MODELS } from "@models/video/constants";
import { describe, expect, it } from "vitest";

import { isComfyLocalVideoModel } from "@/platform/localVideoModels";

import { isHiddenMagoRenderEngine } from "./isHiddenMagoRenderEngine";

describe("isHiddenMagoRenderEngine on desktop", () => {
  it("never hides a model that renders in the local ComfyUI", () => {
    const hiddenLocalModels = RENDER_MODELS.filter(
      (model) =>
        isComfyLocalVideoModel(model.name) &&
        isHiddenMagoRenderEngine(model.name)
    );

    expect(hiddenLocalModels).toEqual([]);
  });

  it("offers none of the engines the backend refuses", () => {
    const offeredHiddenEngines = RENDER_MODELS.filter(
      (model) =>
        isHiddenMagoRenderEngine(model.name) &&
        model.status !== "hidden" &&
        model.status !== "deprecated"
    ).map((model) => model.name);

    expect(offeredHiddenEngines).toEqual([]);
  });
});
