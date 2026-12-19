import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { buildShotFrameRange } from "./buildShotFrameRange";
import { buildShotVideoSettings } from "./buildShotVideoSettings";

describe.each<ShotRenderEngine>([
  VideoEngine.seedance_2_5,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
])("Seedance run settings on %s", (shotEngine) => {
  it.each([
    [96, 96],
    [132, 144],
    [156, 144],
    [158, 168],
    [720, 720]
  ])(
    "sends %s project frames as an exclusive range ending at %s",
    (projectFrames, expectedEnd) => {
      expect(
        buildShotVideoSettings({
          shotEngine,
          frameRange: buildShotFrameRange(projectFrames),
          maxQualityRetries: 3,
          isHappyWanPrimeSelected: true
        })
      ).toEqual({
        engine: shotEngine,
        prompt_rewrite: "mago",
        frame_range: [0, expectedEnd],
        max_quality_retries: 0
      });
    }
  );
});

describe("HappyWan run settings", () => {
  it.each([true, false])(
    "sends whole seconds, no quality retries and prime %s",
    (isHappyWanPrimeSelected) => {
      expect(
        buildShotVideoSettings({
          shotEngine: HAPPY_WAN_SHOT_RENDER_ENGINE,
          frameRange: buildShotFrameRange(132),
          maxQualityRetries: 3,
          isHappyWanPrimeSelected
        })
      ).toEqual({
        engine: HAPPY_WAN_SHOT_RENDER_ENGINE,
        prompt_rewrite: "mago",
        frame_range: [0, 144],
        max_quality_retries: 0,
        prime: isHappyWanPrimeSelected
      });
    }
  );
});

describe("Prime on other engines", () => {
  it("is never sent", () => {
    expect(
      buildShotVideoSettings({
        shotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
        frameRange: buildShotFrameRange(96),
        maxQualityRetries: 3,
        isHappyWanPrimeSelected: true
      })
    ).not.toHaveProperty("prime");
  });
});
