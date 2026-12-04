import { MinimaxResolutionTier } from "./findNearestMinimaxResolutionTier";

interface FrameCountAndTokens {
  frames: number;
  tokens: number;
}

const MINIMAX_H3_MAX_768P_AND_1080P_SOURCE_VIDEO_TOKENS_BY_FRAMES: readonly FrameCountAndTokens[] =
  [
    { frames: 48, tokens: 12096 },
    { frames: 120, tokens: 32256 },
    { frames: 240, tokens: 67536 },
    { frames: 360, tokens: 102816 }
  ];

const MINIMAX_H3_MAX_SOURCE_VIDEO_TOKENS_BY_FRAMES: Record<
  MinimaxResolutionTier,
  readonly FrameCountAndTokens[]
> = {
  "480P": [
    { frames: 48, tokens: 4680 },
    { frames: 120, tokens: 12480 },
    { frames: 240, tokens: 26130 },
    { frames: 360, tokens: 39780 }
  ],
  "768P": MINIMAX_H3_MAX_768P_AND_1080P_SOURCE_VIDEO_TOKENS_BY_FRAMES,
  "1080P": MINIMAX_H3_MAX_768P_AND_1080P_SOURCE_VIDEO_TOKENS_BY_FRAMES
};

const interpolateTokens = (
  { frames: startFrames, tokens: startTokens }: FrameCountAndTokens,
  { frames: endFrames, tokens: endTokens }: FrameCountAndTokens,
  frames: number
): number =>
  startTokens +
  ((endTokens - startTokens) * (frames - startFrames)) /
    (endFrames - startFrames);

export const countMinimaxH3MaxSourceVideoTokens = ({
  sourceVideoFrames,
  resolutionTier
}: {
  sourceVideoFrames: number;
  resolutionTier: MinimaxResolutionTier;
}): number => {
  const publishedPoints =
    MINIMAX_H3_MAX_SOURCE_VIDEO_TOKENS_BY_FRAMES[resolutionTier];
  if (sourceVideoFrames <= 0) return 0;

  const { frames: firstFrames, tokens: firstTokens } = publishedPoints[0];
  if (sourceVideoFrames <= firstFrames) {
    return (firstTokens * sourceVideoFrames) / firstFrames;
  }

  for (let pointIndex = 1; pointIndex < publishedPoints.length; pointIndex++) {
    if (sourceVideoFrames <= publishedPoints[pointIndex].frames) {
      return interpolateTokens(
        publishedPoints[pointIndex - 1],
        publishedPoints[pointIndex],
        sourceVideoFrames
      );
    }
  }

  return interpolateTokens(
    publishedPoints[publishedPoints.length - 2],
    publishedPoints[publishedPoints.length - 1],
    sourceVideoFrames
  );
};
