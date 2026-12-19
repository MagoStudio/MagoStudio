import { RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import { estimateFinalizeDraftCredits } from "./estimateFinalizeDraftCredits";
import { estimateGenerateVideoCredits } from "./estimateGenerateVideoCredits";

const draftRenderSettings = {
  mago_engine: "runmux_seedance_2_5",
  resolution: "480p",
  durationInSeconds: 8,
  draft: true
};

describe("estimateFinalizeDraftCredits", () => {
  it("prices the draft's model and duration at the final resolution", () => {
    expect(
      estimateFinalizeDraftCredits({
        draftRenderSettings,
        finalResolution: "1080p"
      })
    ).toBe(
      estimateGenerateVideoCredits({
        model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        resolution: "1080p",
        durationSeconds: 8
      })
    );
  });

  it("has no price for a render whose model it does not know", () => {
    expect(
      estimateFinalizeDraftCredits({
        draftRenderSettings: { ...draftRenderSettings, mago_engine: "v8" },
        finalResolution: "1080p"
      })
    ).toBeUndefined();
  });
});
