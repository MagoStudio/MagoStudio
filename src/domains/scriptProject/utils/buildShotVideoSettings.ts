import { ShotRenderEngine } from "../constants";

import { isSeedance2_5ShotRenderEngine } from "./isSeedance2_5ShotRenderEngine";
import { roundHalfToEven } from "./roundHalfToEven";
import { SHOT_FPS } from "./snapShotFrames";

export const buildShotVideoSettings = ({
  shotEngine,
  frameRange,
  maxQualityRetries
}: {
  shotEngine: ShotRenderEngine;
  frameRange: [number, number];
  maxQualityRetries: number;
}): {
  engine: ShotRenderEngine;
  prompt_rewrite: "mago";
  frame_range: [number, number];
  max_quality_retries: number;
} => ({
  engine: shotEngine,
  prompt_rewrite: "mago",
  // Integrated engines read endpoint-exclusive ranges and render whole seconds.
  frame_range: isSeedance2_5ShotRenderEngine(shotEngine)
    ? [
        frameRange[0],
        frameRange[0] +
          roundHalfToEven((frameRange[1] - frameRange[0] + 1) / SHOT_FPS) *
            SHOT_FPS
      ]
    : frameRange,
  // This flow does not opt into enable_metrics, so Seedance cannot retry quality checks.
  max_quality_retries: isSeedance2_5ShotRenderEngine(shotEngine)
    ? 0
    : maxQualityRetries
});
