type ShortEdgeTier<Tier extends string> = {
  tier: Tier;
  shortEdgePx: number;
};

export const findNearestShortEdgeTier = <Tier extends string>(
  tiersInAscendingShortEdge: readonly [
    ShortEdgeTier<Tier>,
    ...ShortEdgeTier<Tier>[]
  ],
  shortEdgePx: number
): Tier =>
  tiersInAscendingShortEdge.reduce((nearestTier, candidateTier) =>
    Math.abs(candidateTier.shortEdgePx - shortEdgePx) <
    Math.abs(nearestTier.shortEdgePx - shortEdgePx)
      ? candidateTier
      : nearestTier
  ).tier;
