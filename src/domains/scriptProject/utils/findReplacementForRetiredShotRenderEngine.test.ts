import { VideoEngine } from "@models/video/types";
import { describe, expect, test } from "vitest";

import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "../constants";

import { findReplacementForRetiredShotRenderEngine } from "./findReplacementForRetiredShotRenderEngine";

describe("findReplacementForRetiredShotRenderEngine", () => {
  test("moves fal Seedance 2.5 to Runmux Seedance 2.5, not to the new-project default", () => {
    expect(
      findReplacementForRetiredShotRenderEngine(VideoEngine.seedance_2_5)
    ).toBe(RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE);
  });

  test.each([VideoEngine.minimax_reference, "some_removed_engine", undefined])(
    "moves %s to the new-project default",
    (retiredShotEngine) => {
      expect(findReplacementForRetiredShotRenderEngine(retiredShotEngine)).toBe(
        RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
      );
    }
  );
});
