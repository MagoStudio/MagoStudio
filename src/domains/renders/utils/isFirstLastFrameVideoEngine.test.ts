import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { isFirstLastFrameVideoEngine } from "./isFirstLastFrameVideoEngine";

describe("isFirstLastFrameVideoEngine", () => {
  it.each([
    VideoEngine.runmux_seedance_2_5_fl2v,
    VideoEngine.runmux_seedance_2_5_flash_fl2v
  ])("returns true for %s", (engine) => {
    expect(isFirstLastFrameVideoEngine(engine)).toBe(true);
  });

  it.each([
    VideoEngine.runmux_seedance_2_5,
    VideoEngine.runmux_seedance_2_5_flash,
    VideoEngine.minimax_h3_max,
    VideoEngine.seedance_2_i2v
  ])("returns false for the reference engine %s", (engine) => {
    expect(isFirstLastFrameVideoEngine(engine)).toBe(false);
  });

  it("returns false for undefined and unknown strings", () => {
    expect(isFirstLastFrameVideoEngine(undefined)).toBe(false);
    expect(isFirstLastFrameVideoEngine("unknown_engine")).toBe(false);
  });
});
