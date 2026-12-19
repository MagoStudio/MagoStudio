import { topazPrecisionUpscalerRenderModel } from "@models/video/topazPrecisionUpscalerRenderModel";
import { VideoEngine, VideoSettings } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { buildRenderPayload } from "../buildRenderPayload";

import { alwaysEmittedWireKeys } from "./alwaysEmittedWireKeys";
import { baseRenderPayloadInput } from "./baseRenderPayloadInput";
import { expectNoLegacyImageKeys } from "./expectNoLegacyImageKeys";
import { WIRE_KEYS_PENDING_REMOVAL_MAG_4625 } from "./wireKeysPendingRemovalMag4625";

const canonicalRenderSettings: VideoSettings = {
  mago_engine: VideoEngine.topaz_precision,
  upscale_factor: "4",
  width: 1280,
  height: 720
};

const expectedBody = {
  parent_layer_id: baseRenderPayloadInput.parentLayerId,
  frame_range: baseRenderPayloadInput.frameRange,
  render_mode: baseRenderPayloadInput.renderMode,
  render_settings: {
    magov2: {
      mago_engine: "topaz_precision",
      upscale_factor: 4,
      fps: 24,
      ...WIRE_KEYS_PENDING_REMOVAL_MAG_4625,
      ...alwaysEmittedWireKeys({
        frameRange: baseRenderPayloadInput.frameRange,
        convertExrsToPngs: true
      })
    }
  },
  sources: { video: baseRenderPayloadInput.inputTrackId },
  render_engine: "magov2"
};

describe("buildRenderPayload wire pin — topaz_precision", () => {
  it("pins the full request body: the factor as a number, the source fps, no size, no images", () => {
    const body = buildRenderPayload({
      ...baseRenderPayloadInput,
      model: topazPrecisionUpscalerRenderModel,
      renderSettings: canonicalRenderSettings,
      sources: []
    });

    expect(body).toEqual(expectedBody);
    expectNoLegacyImageKeys(body.render_settings.magov2);
  });

  it("sends no crop fields even when a crop is set, because Topaz cannot crop", () => {
    const body = buildRenderPayload({
      ...baseRenderPayloadInput,
      model: topazPrecisionUpscalerRenderModel,
      renderSettings: canonicalRenderSettings,
      sources: [],
      crop: { x: 0.1, y: 0.2, width: 0.5, height: 0.4 }
    });

    expect(body).toEqual(expectedBody);
  });
});
