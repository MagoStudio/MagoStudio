import { RUNMUX_CREDITS_PER_USD } from "./estimateRunmuxSeedance2_5ShotRenderCredits";
import {
  findNearestSeedanceResolutionTier,
  SeedanceResolutionTier
} from "./findNearestSeedanceResolutionTier";

const HAPPY_WAN_USD_PER_OUTPUT_SECOND: Record<SeedanceResolutionTier, number> =
  { "480p": 0.05, "720p": 0.1, "1080p": 0.2 };

const HAPPY_WAN_PRIME_USD_PER_OUTPUT_SECOND: Record<
  SeedanceResolutionTier,
  number
> = { "480p": 0.068, "720p": 0.14, "1080p": 0.28 };

const HAPPY_WAN_PRIME_USD_PER_REFERENCE_VIDEO_SECOND: Record<
  SeedanceResolutionTier,
  number
> = { "480p": 0.0408, "720p": 0.084, "1080p": 0.168 };

const HAPPY_WAN_DISCOUNT_ENDS_AT_MS = Date.parse("2026-12-14T00:00:00Z");

const HAPPY_WAN_DISCOUNTED_USD_MULTIPLIER = 0.5;

const CREDITS_DECIMAL_PLACES_BEFORE_CEIL = 6;

const roundToDecimalPlaces = (value: number, decimalPlaces: number): number =>
  Number(value.toFixed(decimalPlaces));

export const estimateHappyWanRenderCredits = ({
  isPrime,
  shortEdgePx,
  billedSeconds,
  referenceVideoSeconds,
  now = Date.now()
}: {
  isPrime: boolean;
  shortEdgePx: number;
  billedSeconds: number;
  referenceVideoSeconds: number;
  now?: number;
}): number => {
  if (shortEdgePx <= 0 || billedSeconds <= 0) return 0;

  const resolutionTier = findNearestSeedanceResolutionTier(shortEdgePx);
  const usdPerOutputSecond = isPrime
    ? HAPPY_WAN_PRIME_USD_PER_OUTPUT_SECOND[resolutionTier]
    : HAPPY_WAN_USD_PER_OUTPUT_SECOND[resolutionTier];
  const usdPerReferenceVideoSecond = isPrime
    ? HAPPY_WAN_PRIME_USD_PER_REFERENCE_VIDEO_SECOND[resolutionTier]
    : HAPPY_WAN_USD_PER_OUTPUT_SECOND[resolutionTier];
  const listPriceUsd =
    billedSeconds * usdPerOutputSecond +
    referenceVideoSeconds * usdPerReferenceVideoSecond;
  const isHappyWanDiscountActive = now < HAPPY_WAN_DISCOUNT_ENDS_AT_MS;
  const chargedUsd = isHappyWanDiscountActive
    ? listPriceUsd * HAPPY_WAN_DISCOUNTED_USD_MULTIPLIER
    : listPriceUsd;

  return Math.ceil(
    roundToDecimalPlaces(
      chargedUsd * RUNMUX_CREDITS_PER_USD,
      CREDITS_DECIMAL_PLACES_BEFORE_CEIL
    )
  );
};
