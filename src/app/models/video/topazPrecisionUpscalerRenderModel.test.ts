import { describe, expect, it } from "vitest";

import { topazPrecisionUpscalerRenderModel } from "./topazPrecisionUpscalerRenderModel";

const TEN_SECONDS_AT_24_FPS_FRAME_COUNT = 240;

describe("topazPrecisionUpscalerRenderModel", () => {
  it("estimates credits from the source size and fps merged into the settings", () => {
    expect(
      topazPrecisionUpscalerRenderModel.calcEstimatedRenderTime(
        {
          upscale_factor: "2",
          width: 1280,
          height: 720,
          fps: 24,
          input_video_fps: 24
        },
        TEN_SECONDS_AT_24_FPS_FRAME_COUNT
      ).impactToShow
    ).toBe(1224);
  });

  it("prices a 60 fps source at twice a 30 fps one", () => {
    expect(
      topazPrecisionUpscalerRenderModel.calcEstimatedRenderTime(
        {
          upscale_factor: "2",
          width: 1280,
          height: 720,
          fps: 60,
          input_video_fps: 60
        },
        600
      ).impactToShow
    ).toBe(2448);
  });

  it("estimates 0 credits while the source video's own fps is unknown", () => {
    expect(
      topazPrecisionUpscalerRenderModel.calcEstimatedRenderTime(
        { upscale_factor: "2", width: 1280, height: 720, fps: 24 },
        TEN_SECONDS_AT_24_FPS_FRAME_COUNT
      ).impactToShow
    ).toBe(0);
  });

  it("estimates 0 credits while the Shot fps is unknown", () => {
    expect(
      topazPrecisionUpscalerRenderModel.calcEstimatedRenderTime(
        { upscale_factor: "2", width: 1280, height: 720, input_video_fps: 24 },
        TEN_SECONDS_AT_24_FPS_FRAME_COUNT
      ).impactToShow
    ).toBe(0);
  });

  it("sends the factor as a number with the source fps, and no size or prompt", () => {
    expect(
      topazPrecisionUpscalerRenderModel.formatValuesForBackend?.(
        {
          mago_engine: "topaz_precision",
          upscale_factor: "4",
          width: 1280,
          height: 720,
          prompt: "ignored"
        },
        { frameRange: [0, 239], fps: 24, sources: [] }
      )
    ).toEqual({ mago_engine: "topaz_precision", upscale_factor: 4, fps: 24 });
  });

  it("turns a stored numeric factor back into the dropdown's string value", () => {
    expect(
      topazPrecisionUpscalerRenderModel.formatValuesForFrontend?.({
        upscale_factor: 4
      })
    ).toEqual({ upscale_factor: "4" });
  });

  it("is credits only and offers no frame download", () => {
    expect(
      topazPrecisionUpscalerRenderModel.modeAvailability?.isRelaxedModeAvailable
    ).toBe(false);
    expect(topazPrecisionUpscalerRenderModel.disableDownload).toEqual([
      "frames",
      "video+frames"
    ]);
  });
});
