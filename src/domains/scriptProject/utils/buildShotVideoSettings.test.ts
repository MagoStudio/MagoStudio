import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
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
          maxQualityRetries: 3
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
