import { FAL_CREDITS_PER_USD } from "@domains/scriptProject/utils/falCreditsPerUsd";

const TOPAZ_720P_SHORT_EDGE_CEILING_PX = 720;
const TOPAZ_1080P_SHORT_EDGE_CEILING_PX = 1080;
const TOPAZ_720P_USD_PER_OUTPUT_SECOND = 0.01;
const TOPAZ_1080P_USD_PER_OUTPUT_SECOND = 0.02;
const TOPAZ_4K_USD_PER_OUTPUT_SECOND = 0.06;

const TOPAZ_USD_PER_OUTPUT_SECOND_BY_SHORT_EDGE_CEILING: ReadonlyArray<
  readonly [number, number]
> = [
  [TOPAZ_720P_SHORT_EDGE_CEILING_PX, TOPAZ_720P_USD_PER_OUTPUT_SECOND],
  [TOPAZ_1080P_SHORT_EDGE_CEILING_PX, TOPAZ_1080P_USD_PER_OUTPUT_SECOND],
  [Number.POSITIVE_INFINITY, TOPAZ_4K_USD_PER_OUTPUT_SECOND]
];

const TOPAZ_PRICED_SOURCE_FPS = 30;
const BACKEND_CREDIT_ROUNDING_DECIMALS = 6;

const findTopazUsdPerOutputSecond = (outputShortEdgePx: number): number =>
  TOPAZ_USD_PER_OUTPUT_SECOND_BY_SHORT_EDGE_CEILING.find(
    ([shortEdgeCeilingPx]) => outputShortEdgePx <= shortEdgeCeilingPx
  )?.[1] ?? 0;

const computeTopazSourceFpsMultiplier = (sourceFps: number): number =>
  Math.max(1, sourceFps / TOPAZ_PRICED_SOURCE_FPS);

const isPositiveNumber = (value: number): boolean =>
  Number.isFinite(value) && value > 0;

export const estimateTopazUpscalerRenderCredits = ({
  sourceWidth,
  sourceHeight,
  upscaleFactor,
  billedSeconds,
  sourceFps
}: {
  sourceWidth: number;
  sourceHeight: number;
  upscaleFactor: number;
  billedSeconds: number;
  sourceFps: number;
}): number => {
  const areInputsKnown = [
    sourceWidth,
    sourceHeight,
    upscaleFactor,
    billedSeconds,
    sourceFps
  ].every(isPositiveNumber);
  if (!areInputsKnown) return 0;

  const outputShortEdgePx = Math.round(
    Math.min(sourceWidth, sourceHeight) * upscaleFactor
  );
  const credits =
    billedSeconds *
    findTopazUsdPerOutputSecond(outputShortEdgePx) *
    computeTopazSourceFpsMultiplier(sourceFps) *
    FAL_CREDITS_PER_USD;

  return Math.ceil(Number(credits.toFixed(BACKEND_CREDIT_ROUNDING_DECIMALS)));
};
