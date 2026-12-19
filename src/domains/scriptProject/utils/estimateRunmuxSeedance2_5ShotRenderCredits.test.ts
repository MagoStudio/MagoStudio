import { describe, expect, it } from "vitest";

import {
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { estimateRunmuxSeedance2_5ShotRenderCredits } from "./estimateRunmuxSeedance2_5ShotRenderCredits";

describe("estimateRunmuxSeedance2_5ShotRenderCredits", () => {
  describe.each<ShotRenderEngine>([
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE
  ])("on %s", (shotEngine) => {
    it.each([
      [480, 10, 1246],
      [720, 10, 2785],
      [1080, 10, 6837],
      [720, 8, 2231]
    ])(
      "matches the backend for a %spx short edge over %s s",
      (shortEdgePx, billedSeconds, credits) => {
        expect(
          estimateRunmuxSeedance2_5ShotRenderCredits({
            shotEngine,
            shortEdgePx,
            billedSeconds
          })
        ).toBe(credits);
      }
    );
  });

  describe.each<ShotRenderEngine>([
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE
  ])("on %s", (shotEngine) => {
    it.each([
      [480, 10, 815],
      [720, 10, 1822],
      [1080, 10, 1822]
    ])(
      "matches the backend for a %spx short edge over %s s, capped at 720p",
      (shortEdgePx, billedSeconds, credits) => {
        expect(
          estimateRunmuxSeedance2_5ShotRenderCredits({
            shotEngine,
            shortEdgePx,
            billedSeconds
          })
        ).toBe(credits);
      }
    );
  });
});
