import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

  it("prices MiniMax reference audio at 80 tokens a second inside the shared allowance, like the backend", () => {
    const fourSquareImages: [number, number][] = Array.from(
      { length: 4 },
      () => [1024, 1024]
    );
    const minimax768pFiveSeconds = {
      model: "minimax_h3_max" as const,
      resolution: "768p" as const,
      durationSeconds: 5
    };

    expect(
      estimateGenerateVideoCredits(
        minimax768pFiveSeconds,
        [[1024, 1024]],
        undefined,
        15
      )
    ).toBe(
      estimateGenerateVideoCredits(minimax768pFiveSeconds, [[1024, 1024]])
    );
    expect(
      estimateGenerateVideoCredits(minimax768pFiveSeconds, fourSquareImages)
    ).toBe(816);
    expect(
      estimateGenerateVideoCredits(
        minimax768pFiveSeconds,
        fourSquareImages,
        undefined,
        15
      )
    ).toBe(Math.ceil((0.4 + 0.024) * 2040));
  });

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

  it("prices a Seedance 2.5 draft at the draft resolution, whatever resolution is selected", () => {
    const draftRenderOptions = {
      draft_engines: ["runmux_seedance_2_5"],
      draft_resolution: "480p",
      final_resolutions: ["1080p"]
    };
    const draftCredits = estimateGenerateVideoCredits(
      {
        model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        resolution: "1080p",
        durationSeconds: 5,
        isDraftModeOn: true
      },
      [],
      draftRenderOptions
    );
    expect(draftCredits).toBe(
      estimateGenerateVideoCredits({
        model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        resolution: "480p",
        durationSeconds: 5
      })
    );
  });

  describe("after the HappyWan discount ends", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(Date.UTC(2026, 11, 20));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      { resolution: "720p", isHappyWanPrimeSelected: false, credits: 600 },
      { resolution: "720p", isHappyWanPrimeSelected: true, credits: 840 },
      { resolution: "480p", isHappyWanPrimeSelected: false, credits: 300 },
      { resolution: "480p", isHappyWanPrimeSelected: true, credits: 408 }
    ] as const)(
      "prices five HappyWan seconds at $resolution, Prime $isHappyWanPrimeSelected, at $credits",
      ({ resolution, isHappyWanPrimeSelected, credits }) => {
        expect(
          estimateGenerateVideoCredits(
            {
              model: "happy_wan",
              resolution,
              durationSeconds: 5,
              isHappyWanPrimeSelected
            },
            [[512, 512]],
            undefined,
            12
          )
        ).toBe(credits);
      }
    );
  });
});
