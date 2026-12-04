const MINIMAX_RESOLUTION_SHORT_EDGE_PX: Record<string, number> = {
  "480P": 480,
  "768P": 768,
  "1080P": 1080
};
const MINIMAX_FALLBACK_RESOLUTION = "768P";

export const MINIMAX_RESOLUTIONS = Object.keys(
  MINIMAX_RESOLUTION_SHORT_EDGE_PX
);

export const findShortEdgePxOfMinimaxResolution = (
  resolution: unknown
): number =>
  (typeof resolution === "string"
    ? MINIMAX_RESOLUTION_SHORT_EDGE_PX[resolution]
    : undefined) ??
  MINIMAX_RESOLUTION_SHORT_EDGE_PX[MINIMAX_FALLBACK_RESOLUTION];
