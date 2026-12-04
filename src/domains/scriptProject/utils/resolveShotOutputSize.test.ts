import { describe, expect, it } from "vitest";

import { RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE } from "../constants";

import { buildOutputSize } from "./buildOutputSize";
import { listResolutionIdsSelectableForShotEngine } from "./listResolutionIdsSelectableForShotEngine";
import { resolveShotOutputSize } from "./resolveShotOutputSize";

describe("Cloud Scenes effective output size", () => {
  const flash = listResolutionIdsSelectableForShotEngine(
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
  );
  it.each(["9:16", "16:9", "1:1", "4:3", "3:4"] as const)(
    "keeps %s when loading an older size or switching to Flash",
    (aspect) => {
      for (const resolution of ["768p", "1080p"] as const) {
        expect(
          resolveShotOutputSize(buildOutputSize(aspect, resolution), flash)
        ).toEqual(buildOutputSize(aspect, "720p"));
      }
      const selected = buildOutputSize(aspect, "480p");
      expect(resolveShotOutputSize(selected, flash)).toEqual(selected);
    }
  );
});
