import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import { isDraftModeAvailableForGenerateVideoModel } from "./isDraftModeAvailableForGenerateVideoModel";

const draftRenderOptions = {
  draft_engines: ["runmux_seedance_2_5"],
  draft_resolution: "480p",
  final_resolutions: ["1080p"]
};

describe("isDraftModeAvailableForGenerateVideoModel", () => {
  it("offers Draft for an engine the backend lists", () => {
    expect(
      isDraftModeAvailableForGenerateVideoModel(
        RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        draftRenderOptions
      )
    ).toBe(true);
  });

  it.each([
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
  ] as const)("does not offer Draft for %s", (model) => {
    expect(
      isDraftModeAvailableForGenerateVideoModel(model, draftRenderOptions)
    ).toBe(false);
  });

  it("offers Draft for full Seedance 2.5 first/last-frame but not Flash first/last-frame when the backend lists only the full one", () => {
    const withFirstLastFrame = {
      ...draftRenderOptions,
      draft_engines: ["runmux_seedance_2_5", "runmux_seedance_2_5_fl2v"]
    };

    expect(
      isDraftModeAvailableForGenerateVideoModel(
        RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
        withFirstLastFrame
      )
    ).toBe(true);
    expect(
      isDraftModeAvailableForGenerateVideoModel(
        RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
        withFirstLastFrame
      )
    ).toBe(false);
  });

  it("does not offer Draft before the backend has answered", () => {
    expect(
      isDraftModeAvailableForGenerateVideoModel(
        RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        undefined
      )
    ).toBe(false);
  });
});
