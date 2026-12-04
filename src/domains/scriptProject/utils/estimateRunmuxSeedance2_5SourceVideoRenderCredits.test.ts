import { describe, expect, it } from "vitest";

import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "../constants";

import { estimateRunmuxSeedance2_5SourceVideoRenderCredits } from "./estimateRunmuxSeedance2_5SourceVideoRenderCredits";

describe("estimateRunmuxSeedance2_5SourceVideoRenderCredits", () => {
  it.each([
    [480, 5, 745],
    [720, 5, 1666],
    [1080, 5, 4090]
  ])(
    "matches the backend for Seedance 2.5 with a %spx short edge over %s s",
    (shortEdgePx, billedSeconds, credits) => {
      expect(
        estimateRunmuxSeedance2_5SourceVideoRenderCredits({
          shotEngine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
          shortEdgePx,
          billedSeconds
        })
      ).toBe(credits);
    }
  );

  it.each([
    [480, 10, 997],
    [720, 5, 1120]
  ])(
    "matches the backend for Seedance 2.5 Flash with a %spx short edge over %s s",
    (shortEdgePx, billedSeconds, credits) => {
      expect(
        estimateRunmuxSeedance2_5SourceVideoRenderCredits({
          shotEngine: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
          shortEdgePx,
          billedSeconds
        })
      ).toBe(credits);
    }
  );
});
