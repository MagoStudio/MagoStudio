import { HAPPY_WAN_SHOT_RENDER_ENGINE, ShotRenderEngine } from "../constants";

import { isShotRenderEnginePlannedLikeSeedance2_5 } from "./isShotRenderEnginePlannedLikeSeedance2_5";
import { roundHalfToEven } from "./roundHalfToEven";
import { SHOT_FPS } from "./snapShotFrames";

export const buildShotVideoSettings = ({
  shotEngine,
  frameRange,
  maxQualityRetries,
  isHappyWanPrimeSelected
}: {
  shotEngine: ShotRenderEngine;
  frameRange: [number, number];
  maxQualityRetries: number;
  isHappyWanPrimeSelected: boolean;
}): {
  engine: ShotRenderEngine;
  prompt_rewrite: "mago";
  frame_range: [number, number];
  max_quality_retries: number;
  prime?: boolean;
} => ({
  engine: shotEngine,
  prompt_rewrite: "mago",
  // Integrated engines read endpoint-exclusive ranges and render whole seconds.
  frame_range: isShotRenderEnginePlannedLikeSeedance2_5(shotEngine)
    ? [
        frameRange[0],
        frameRange[0] +
          roundHalfToEven((frameRange[1] - frameRange[0] + 1) / SHOT_FPS) *
            SHOT_FPS
      ]
    : frameRange,
  // This flow does not opt into enable_metrics, so Seedance cannot retry quality checks.
  max_quality_retries: isShotRenderEnginePlannedLikeSeedance2_5(shotEngine)
    ? 0
    : maxQualityRetries,
  ...(shotEngine === HAPPY_WAN_SHOT_RENDER_ENGINE
    ? { prime: isHappyWanPrimeSelected }
    : {})
});
