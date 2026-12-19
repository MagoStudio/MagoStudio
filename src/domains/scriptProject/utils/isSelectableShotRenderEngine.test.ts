import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "../constants";

import { isSelectableShotRenderEngine } from "./isSelectableShotRenderEngine";

describe("isSelectableShotRenderEngine", () => {
  it("accepts the Fast engine", () => {
    expect(
      isSelectableShotRenderEngine(MINIMAX_H3_MAX_SHOT_RENDER_ENGINE)
    ).toBe(true);
  });

  it("rejects the retired fal Seedance 2.5 engine", () => {
    expect(isSelectableShotRenderEngine(VideoEngine.seedance_2_5)).toBe(false);
  });

  it.each([
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
  ])("accepts the Runmux Seedance 2.5 engine %s", (shotEngine) => {
    expect(isSelectableShotRenderEngine(shotEngine)).toBe(true);
  });

  it.each([
    RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE
  ])("rejects the Generate Video only engine %s", (shotEngine) => {
    expect(isSelectableShotRenderEngine(shotEngine)).toBe(false);
  });

  it("rejects the retired Slow engine", () => {
    expect(isSelectableShotRenderEngine(VideoEngine.minimax_reference)).toBe(
      false
    );
  });

  it("rejects a value the backend does not understand", () => {
    expect(isSelectableShotRenderEngine("v8.0.0")).toBe(false);
  });

  it("rejects an absent value", () => {
    expect(isSelectableShotRenderEngine(undefined)).toBe(false);
    expect(isSelectableShotRenderEngine(null)).toBe(false);
  });
});
