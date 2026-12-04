import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import {
  listGenerateVideoResolutions,
  resolveGenerateVideoResolutionForModel
} from "./resolveGenerateVideoResolutionForModel";

describe("resolveGenerateVideoResolutionForModel", () => {
  it("offers the three FAL resolutions and maps the middle tier when switching models", () => {
    expect(listGenerateVideoResolutions("minimax_h3_max")).toEqual([
      "480p",
      "768p",
      "1080p"
    ]);
    expect(
      resolveGenerateVideoResolutionForModel({
        model: "minimax_h3_max",
        resolution: "720p"
      })
    ).toBe("768p");
    expect(
      resolveGenerateVideoResolutionForModel({
        model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
        resolution: "768p"
      })
    ).toBe("720p");
  });

  it("keeps 1080p on Seedance 2.5", () => {
    expect(
      resolveGenerateVideoResolutionForModel({
        model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        resolution: "1080p"
      })
    ).toBe("1080p");
  });

  it("moves 1080p to 720p on Seedance 2.5 Flash", () => {
    expect(
      resolveGenerateVideoResolutionForModel({
        model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
        resolution: "1080p"
      })
    ).toBe("720p");
  });

  it("keeps a resolution Flash supports", () => {
    expect(
      resolveGenerateVideoResolutionForModel({
        model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
        resolution: "480p"
      })
    ).toBe("480p");
  });
});
