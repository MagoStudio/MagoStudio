import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { isSeedance2_5ShotRenderEngine } from "./isSeedance2_5ShotRenderEngine";

describe("isSeedance2_5ShotRenderEngine", () => {
  it.each<ShotRenderEngine>([
    VideoEngine.seedance_2_5,
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
  ])("accepts %s", (shotEngine) => {
    expect(isSeedance2_5ShotRenderEngine(shotEngine)).toBe(true);
  });

  it.each<ShotRenderEngine>([
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    VideoEngine.minimax_reference
  ])("rejects %s", (shotEngine) => {
    expect(isSeedance2_5ShotRenderEngine(shotEngine)).toBe(false);
  });

  it("rejects an absent engine", () => {
    expect(isSeedance2_5ShotRenderEngine(undefined)).toBe(false);
  });
});
