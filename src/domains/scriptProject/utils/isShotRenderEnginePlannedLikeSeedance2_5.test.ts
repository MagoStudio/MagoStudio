import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { isShotRenderEnginePlannedLikeSeedance2_5 } from "./isShotRenderEnginePlannedLikeSeedance2_5";

describe("isShotRenderEnginePlannedLikeSeedance2_5", () => {
  it.each<ShotRenderEngine>([
    VideoEngine.seedance_2_5,
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    HAPPY_WAN_SHOT_RENDER_ENGINE
  ])("accepts %s", (shotEngine) => {
    expect(isShotRenderEnginePlannedLikeSeedance2_5(shotEngine)).toBe(true);
  });

  it.each<ShotRenderEngine>([
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    VideoEngine.minimax_reference
  ])("rejects %s", (shotEngine) => {
    expect(isShotRenderEnginePlannedLikeSeedance2_5(shotEngine)).toBe(false);
  });

  it("rejects an absent engine", () => {
    expect(isShotRenderEnginePlannedLikeSeedance2_5(undefined)).toBe(false);
  });
});
