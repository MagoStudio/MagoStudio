import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "../constants";

import { buildShotFrameRange } from "./buildShotFrameRange";
import { buildShotVideoSettings } from "./buildShotVideoSettings";
import { countShotFrameRangeFrames } from "./countShotFrameRangeFrames";

describe("countShotFrameRangeFrames", () => {
  it("counts both ends for an engine that reads an inclusive range", () => {
    expect(
      countShotFrameRangeFrames({
        frameRange: buildShotFrameRange(73),
        shotEngine: VideoEngine.minimax_reference
      })
    ).toBe(73);
  });

  it("reads back the whole-second length a Seedance run was sent", () => {
    const { frame_range: sentFrameRange } = buildShotVideoSettings({
      shotEngine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
      frameRange: buildShotFrameRange(120),
      maxQualityRetries: 0,
      isHappyWanPrimeSelected: false
    });

    expect(
      countShotFrameRangeFrames({
        frameRange: sentFrameRange,
        shotEngine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
      })
    ).toBe(120);
  });

  it("reads a MiniMax H3 range the way the backend does, without its end frame", () => {
    expect(
      countShotFrameRangeFrames({
        frameRange: [0, 120],
        shotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
      })
    ).toBe(120);
  });
});
