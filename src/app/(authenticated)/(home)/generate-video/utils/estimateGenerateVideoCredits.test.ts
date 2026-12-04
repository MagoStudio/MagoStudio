import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import { estimateGenerateVideoCredits } from "./estimateGenerateVideoCredits";

describe("estimateGenerateVideoCredits", () => {
  it.each([
    ["480p", 510],
    ["768p", 816],
    ["1080p", 1632]
  ] as const)(
    "uses the MiniMax reference price for five seconds at %s",
    (resolution, credits) => {
      expect(
        estimateGenerateVideoCredits(
          { model: "minimax_h3_max", resolution, durationSeconds: 5 },
          [[512, 512]]
        )
      ).toBe(credits);
    }
  );

  it("prices the defaults: Flash, 480p, 5 s", () => {
    expect(
      estimateGenerateVideoCredits({
        model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
        resolution: "480p",
        durationSeconds: 5
      })
    ).toBe(412);
  });

  it("matches the price for Flash, 480p, 10 s", () => {
    expect(
      estimateGenerateVideoCredits({
        model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
        resolution: "480p",
        durationSeconds: 10
      })
    ).toBe(815);
  });

  it("matches the price for Flash, 720p, 10 s", () => {
    expect(
      estimateGenerateVideoCredits({
        model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
        resolution: "720p",
        durationSeconds: 10
      })
    ).toBe(1822);
  });

  it("prices Seedance 2.5 higher than Flash for the same settings", () => {
    const flashCredits = estimateGenerateVideoCredits({
      model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
      resolution: "720p",
      durationSeconds: 10
    });
    const seedance2_5Credits = estimateGenerateVideoCredits({
      model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
      resolution: "720p",
      durationSeconds: 10
    });
    expect(seedance2_5Credits).toBeGreaterThan(flashCredits);
  });
});
