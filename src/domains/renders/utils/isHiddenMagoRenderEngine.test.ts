import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { isHiddenMagoRenderEngine } from "./isHiddenMagoRenderEngine";

describe("isHiddenMagoRenderEngine", () => {
  it.each([
    VideoEngine.V2_5_0,
    VideoEngine.V3_1_0,
    VideoEngine.V3_2_0,
    VideoEngine.V3_3_0,
    VideoEngine.V3_3_0_CNETS,
    VideoEngine.V3_4_0,
    VideoEngine.V4_0_0,
    VideoEngine.V4_1_0,
    VideoEngine.V5_0_0,
    VideoEngine.V5_1_0,
    VideoEngine.V7_0_0,
    VideoEngine.V8_0_0,
    VideoEngine.v1_0_0_upscaler,
    VideoEngine.v2_0_0_esrgan_upscaler,
    VideoEngine.v1_0_0_mask,
    VideoEngine.minimax_reference
  ])("hides the Mago render engine %s", (engine) => {
    expect(isHiddenMagoRenderEngine(engine)).toBe(true);
  });

  it.each([
    VideoEngine.happy_wan,
    VideoEngine.runmux_seedance_2_5,
    VideoEngine.minimax_h3_max,
    VideoEngine.kling_o3_edit_pro,
    VideoEngine.topaz_precision,
    VideoEngine.seedance_2_i2v
  ])("keeps the API engine %s", (engine) => {
    expect(isHiddenMagoRenderEngine(engine)).toBe(false);
  });

  it("keeps a missing engine", () => {
    expect(isHiddenMagoRenderEngine(undefined)).toBe(false);
  });
});
