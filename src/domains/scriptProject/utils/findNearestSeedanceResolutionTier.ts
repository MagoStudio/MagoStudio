import { findNearestShortEdgeTier } from "./findNearestShortEdgeTier";

const SEEDANCE_RESOLUTION_TIERS = [
  { tier: "480p", shortEdgePx: 480 },
  { tier: "720p", shortEdgePx: 720 },
  { tier: "1080p", shortEdgePx: 1080 }
] as const;

export type SeedanceResolutionTier =
  (typeof SEEDANCE_RESOLUTION_TIERS)[number]["tier"];

export const findNearestSeedanceResolutionTier = (
  shortEdgePx: number
): SeedanceResolutionTier =>
  findNearestShortEdgeTier(SEEDANCE_RESOLUTION_TIERS, shortEdgePx);
