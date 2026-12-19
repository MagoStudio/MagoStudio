import { calcMagoV9RenderTimeSeconds } from "@models/video/minimaxReferenceVideoModel";
import { VideoEngine } from "@models/video/types";
import { calcMagoNativeRenderCredits } from "@utils/calcMagoNativeRenderCredits";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { countMinimaxH3MaxSourceVideoTokens } from "./countMinimaxH3MaxSourceVideoTokens";
import { estimateHappyWanRenderCredits } from "./estimateHappyWanRenderCredits";
import { estimateRunmuxSeedance2_5ShotRenderCredits } from "./estimateRunmuxSeedance2_5ShotRenderCredits";
import { FAL_CREDITS_PER_USD } from "./falCreditsPerUsd";
import {
  MinimaxResolutionTier,
  findNearestMinimaxResolutionTier
} from "./findNearestMinimaxResolutionTier";
import {
  findNearestSeedanceResolutionTier,
  SeedanceResolutionTier
} from "./findNearestSeedanceResolutionTier";
import { isRunmuxSeedance2_5ShotRenderEngine } from "./isRunmuxSeedance2_5ShotRenderEngine";
import { isSeedance2_5ShotRenderEngine } from "./isSeedance2_5ShotRenderEngine";
import { roundHalfToEven } from "./roundHalfToEven";
import { SHOT_FPS } from "./snapShotFrames";

const estimateV9ShotRenderCredits = ({
  outputSize,
  shotFrames
}: {
  outputSize: [number, number];
  shotFrames: number;
}): number => {
  const longEdgePx = Math.max(outputSize[0], outputSize[1]);

  if (longEdgePx <= 0 || shotFrames <= 0) return 0;

  return calcMagoNativeRenderCredits(
    VideoEngine.minimax_reference,
    calcMagoV9RenderTimeSeconds({
      longEdgePx,
      requestedFrameCount: shotFrames
    })
  );
};

const MINIMAX_H3_MAX_FAL_USD_PER_OUTPUT_SECOND_BY_TIER: Record<
  MinimaxResolutionTier,
  number
> = {
  "480P": 0.05,
  "768P": 0.08,
  "1080P": 0.16
};
const MINIMAX_H3_MAX_FAL_FREE_REFERENCE_TOKENS = 4096;
const MINIMAX_H3_MAX_FAL_USD_PER_THOUSAND_REFERENCE_TOKENS = 0.02;
const MINIMAX_H3_MAX_FAL_TOKENS_PER_SQUARE_IMAGE = 1024;
const MINIMAX_H3_MAX_FAL_IMAGE_TOKEN_STEP = 32;
const IMAGE_TOKEN_ROUNDING_TOLERANCE = 1e-9;

const countMinimaxH3MaxReferenceImageTokens = (
  imageSize: [number, number] | null
): number => {
  if (!imageSize) return MINIMAX_H3_MAX_FAL_TOKENS_PER_SQUARE_IMAGE;
  const aspectRatio = Math.max(...imageSize) / Math.min(...imageSize);
  return (
    Math.ceil(
      (MINIMAX_H3_MAX_FAL_TOKENS_PER_SQUARE_IMAGE * aspectRatio) /
        MINIMAX_H3_MAX_FAL_IMAGE_TOKEN_STEP -
        IMAGE_TOKEN_ROUNDING_TOLERANCE
    ) * MINIMAX_H3_MAX_FAL_IMAGE_TOKEN_STEP
  );
};

const MINIMAX_H3_MAX_FAL_TOKENS_PER_REFERENCE_AUDIO_SECOND = 80;

const estimateMinimaxShotRenderCredits = ({
  outputSize,
  shotFrames,
  referenceImageSizes,
  sourceVideoFrames,
  referenceAudioSeconds
}: {
  outputSize: [number, number];
  shotFrames: number;
  referenceImageSizes: ([number, number] | null)[];
  sourceVideoFrames: number;
  referenceAudioSeconds: number;
}): number => {
  const shortEdgePx = Math.min(outputSize[0], outputSize[1]);

  if (shortEdgePx <= 0 || shotFrames <= 0) return 0;

  const billedSeconds = roundHalfToEven(shotFrames / SHOT_FPS);
  const tier = findNearestMinimaxResolutionTier(shortEdgePx);
  const imageTokens = referenceImageSizes.reduce(
    (totalTokens, imageSize) =>
      totalTokens + countMinimaxH3MaxReferenceImageTokens(imageSize),
    0
  );
  const sourceVideoTokens = countMinimaxH3MaxSourceVideoTokens({
    sourceVideoFrames,
    resolutionTier: tier
  });
  const referenceAudioTokens =
    MINIMAX_H3_MAX_FAL_TOKENS_PER_REFERENCE_AUDIO_SECOND *
    referenceAudioSeconds;
  const billedReferenceTokens = Math.max(
    0,
    imageTokens +
      sourceVideoTokens +
      referenceAudioTokens -
      MINIMAX_H3_MAX_FAL_FREE_REFERENCE_TOKENS
  );
  const falUsd =
    billedSeconds * MINIMAX_H3_MAX_FAL_USD_PER_OUTPUT_SECOND_BY_TIER[tier] +
    (billedReferenceTokens *
      MINIMAX_H3_MAX_FAL_USD_PER_THOUSAND_REFERENCE_TOKENS) /
      1000;

  return Math.ceil(falUsd * FAL_CREDITS_PER_USD);
};

const FAL_SEEDANCE_2_5_CREDITS_PER_SECOND: Record<
  SeedanceResolutionTier,
  number
> = { "480p": 252, "720p": 566, "1080p": 1274 };

const estimateSeedanceShotRenderCredits = ({
  shotEngine,
  outputSize,
  shotFrames
}: {
  shotEngine: ShotRenderEngine;
  outputSize: [number, number];
  shotFrames: number;
}): number => {
  const shortEdge = Math.min(...outputSize);
  if (shortEdge <= 0 || shotFrames <= 0) return 0;
  const billedSeconds = roundHalfToEven(shotFrames / SHOT_FPS);

  if (isRunmuxSeedance2_5ShotRenderEngine(shotEngine)) {
    return estimateRunmuxSeedance2_5ShotRenderCredits({
      shotEngine,
      shortEdgePx: shortEdge,
      billedSeconds
    });
  }

  return (
    billedSeconds *
    FAL_SEEDANCE_2_5_CREDITS_PER_SECOND[
      findNearestSeedanceResolutionTier(shortEdge)
    ]
  );
};

const estimateHappyWanShotRenderCredits = ({
  outputSize,
  shotFrames,
  isHappyWanPrimeSelected
}: {
  outputSize: [number, number];
  shotFrames: number;
  isHappyWanPrimeSelected: boolean;
}): number =>
  estimateHappyWanRenderCredits({
    isPrime: isHappyWanPrimeSelected,
    shortEdgePx: Math.min(...outputSize),
    billedSeconds: roundHalfToEven(shotFrames / SHOT_FPS),
    referenceVideoSeconds: 0
  });

export const estimateShotRenderCredits = ({
  shotEngine,
  outputSize,
  shotFrames,
  referenceImageSizes,
  sourceVideoFrames = 0,
  referenceAudioSeconds = 0,
  isHappyWanPrimeSelected = false
}: {
  shotEngine: ShotRenderEngine;
  outputSize: [number, number];
  shotFrames: number;
  referenceImageSizes: ([number, number] | null)[];
  sourceVideoFrames?: number;
  referenceAudioSeconds?: number;
  isHappyWanPrimeSelected?: boolean;
}): number =>
  shotEngine === HAPPY_WAN_SHOT_RENDER_ENGINE
    ? estimateHappyWanShotRenderCredits({
        outputSize,
        shotFrames,
        isHappyWanPrimeSelected
      })
    : isSeedance2_5ShotRenderEngine(shotEngine)
      ? estimateSeedanceShotRenderCredits({
          shotEngine,
          outputSize,
          shotFrames
        })
      : shotEngine === MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
        ? estimateMinimaxShotRenderCredits({
            outputSize,
            shotFrames,
            referenceImageSizes,
            sourceVideoFrames,
            referenceAudioSeconds
          })
        : estimateV9ShotRenderCredits({ outputSize, shotFrames });
