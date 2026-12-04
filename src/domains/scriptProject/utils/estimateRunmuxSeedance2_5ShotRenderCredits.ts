import { ShotRenderEngine } from "../constants";

import {
  findNearestSeedanceFlashResolutionTier,
  SeedanceFlashResolutionTier
} from "./findNearestSeedanceFlashResolutionTier";
import {
  findNearestSeedanceResolutionTier,
  SeedanceResolutionTier
} from "./findNearestSeedanceResolutionTier";
import { isRunmuxSeedance2_5FlashShotRenderEngine } from "./isRunmuxSeedance2_5FlashShotRenderEngine";

export const RUNMUX_SEEDANCE_2_5_TOKENS_PER_SECOND: Record<
  SeedanceResolutionTier,
  number
> = { "480p": 9607.5, "720p": 21600, "1080p": 48600 };

export const RUNMUX_SEEDANCE_2_5_USD_PER_M_TOKENS: Record<
  SeedanceResolutionTier,
  number
> = { "480p": 10.7, "720p": 10.7, "1080p": 11.7 };

export const RUNMUX_SEEDANCE_2_5_FLASH_USD_PER_M_TOKENS: Record<
  SeedanceFlashResolutionTier,
  number
> = { "480p": 7, "720p": 7 };

export const RUNMUX_SEEDANCE_2_5_OVERHEAD_TOKENS = 900;

export const RUNMUX_CREDITS_PER_USD = 1200;

const TOKENS_PER_MILLION_TOKENS = 1_000_000;

const findRunmuxResolutionTierAndUsdPerMillionTokens = ({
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
        RUNMUX_SEEDANCE_2_5_FLASH_USD_PER_M_TOKENS[flashResolutionTier]
    };
  }

  const resolutionTier = findNearestSeedanceResolutionTier(shortEdgePx);
  return {
    resolutionTier,
    usdPerMillionTokens: RUNMUX_SEEDANCE_2_5_USD_PER_M_TOKENS[resolutionTier]
  };
};

export const estimateRunmuxSeedance2_5ShotRenderCredits = ({
  shotEngine,
  shortEdgePx,
  billedSeconds
}: {
  shotEngine: ShotRenderEngine;
  shortEdgePx: number;
  billedSeconds: number;
}): number => {
  const { resolutionTier, usdPerMillionTokens } =
    findRunmuxResolutionTierAndUsdPerMillionTokens({ shotEngine, shortEdgePx });
  const tokens =
    RUNMUX_SEEDANCE_2_5_TOKENS_PER_SECOND[resolutionTier] * billedSeconds +
    RUNMUX_SEEDANCE_2_5_OVERHEAD_TOKENS;
  const usd = (tokens / TOKENS_PER_MILLION_TOKENS) * usdPerMillionTokens;
  return Math.ceil(usd * RUNMUX_CREDITS_PER_USD);
};
