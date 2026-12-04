import { ShotRenderEngine } from "../constants";

import {
  RUNMUX_CREDITS_PER_USD,
  RUNMUX_SEEDANCE_2_5_OVERHEAD_TOKENS,
  RUNMUX_SEEDANCE_2_5_TOKENS_PER_SECOND
} from "./estimateRunmuxSeedance2_5ShotRenderCredits";
import {
  findNearestSeedanceFlashResolutionTier,
  SeedanceFlashResolutionTier
} from "./findNearestSeedanceFlashResolutionTier";
import {
  findNearestSeedanceResolutionTier,
  SeedanceResolutionTier
} from "./findNearestSeedanceResolutionTier";
import { isRunmuxSeedance2_5FlashShotRenderEngine } from "./isRunmuxSeedance2_5FlashShotRenderEngine";

const RUNMUX_SEEDANCE_2_5_SOURCE_VIDEO_USD_PER_M_TOKENS: Record<
  SeedanceResolutionTier,
  number
> = { "480p": 6.4, "720p": 6.4, "1080p": 7 };

const RUNMUX_SEEDANCE_2_5_FLASH_SOURCE_VIDEO_USD_PER_M_TOKENS: Record<
  SeedanceFlashResolutionTier,
  number
> = { "480p": 4.3, "720p": 4.3 };

const TOKENS_PER_MILLION_TOKENS = 1_000_000;

const findSourceVideoResolutionTierAndUsdPerMillionTokens = ({
  shotEngine,
  shortEdgePx
}: {
  shotEngine: ShotRenderEngine;
  shortEdgePx: number;
}): { resolutionTier: SeedanceResolutionTier; usdPerMillionTokens: number } => {
  if (isRunmuxSeedance2_5FlashShotRenderEngine(shotEngine)) {
    const flashResolutionTier =
      findNearestSeedanceFlashResolutionTier(shortEdgePx);
    return {
      resolutionTier: flashResolutionTier,
      usdPerMillionTokens:
        RUNMUX_SEEDANCE_2_5_FLASH_SOURCE_VIDEO_USD_PER_M_TOKENS[
          flashResolutionTier
        ]
    };
  }

  const resolutionTier = findNearestSeedanceResolutionTier(shortEdgePx);
  return {
    resolutionTier,
    usdPerMillionTokens:
      RUNMUX_SEEDANCE_2_5_SOURCE_VIDEO_USD_PER_M_TOKENS[resolutionTier]
  };
};

export const estimateRunmuxSeedance2_5SourceVideoRenderCredits = ({
  shotEngine,
  shortEdgePx,
  billedSeconds
}: {
  shotEngine: ShotRenderEngine;
  shortEdgePx: number;
  billedSeconds: number;
}): number => {
  const { resolutionTier, usdPerMillionTokens } =
    findSourceVideoResolutionTierAndUsdPerMillionTokens({
      shotEngine,
      shortEdgePx
    });
  const billedOutputAndSourceVideoSeconds = billedSeconds + billedSeconds;
  const tokens =
    RUNMUX_SEEDANCE_2_5_TOKENS_PER_SECOND[resolutionTier] *
      billedOutputAndSourceVideoSeconds +
    RUNMUX_SEEDANCE_2_5_OVERHEAD_TOKENS;
  const usd = (tokens / TOKENS_PER_MILLION_TOKENS) * usdPerMillionTokens;
  return Math.ceil(usd * RUNMUX_CREDITS_PER_USD);
};
