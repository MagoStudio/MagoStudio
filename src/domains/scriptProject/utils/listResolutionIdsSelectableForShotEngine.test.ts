import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { listResolutionIdsSelectableForShotEngine } from "./listResolutionIdsSelectableForShotEngine";

describe("listResolutionIdsSelectableForShotEngine", () => {
  it.each<ShotRenderEngine>([
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE
  ])("leaves 1080p out on %s", (shotEngine) => {
    expect(listResolutionIdsSelectableForShotEngine(shotEngine)).toEqual([
      "480p",
      "720p"
    ]);
  });

  it.each<ShotRenderEngine>([
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
    VideoEngine.seedance_2_5,
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
  ])("offers 1080p on %s", (shotEngine) => {
    expect(listResolutionIdsSelectableForShotEngine(shotEngine)).toEqual([
      "480p",
      "720p",
      "1080p"
    ]);
  });
});
