import { findNearestShortEdgeTier } from "./findNearestShortEdgeTier";

const SEEDANCE_FLASH_RESOLUTION_TIERS = [
  { tier: "480p", shortEdgePx: 480 },
  { tier: "720p", shortEdgePx: 720 }
] as const;

export type SeedanceFlashResolutionTier =
  (typeof SEEDANCE_FLASH_RESOLUTION_TIERS)[number]["tier"];

export const findNearestSeedanceFlashResolutionTier = (
  shortEdgePx: number
): SeedanceFlashResolutionTier =>
  findNearestShortEdgeTier(SEEDANCE_FLASH_RESOLUTION_TIERS, shortEdgePx);
