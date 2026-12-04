import { PRICE_CENTS_DIVISOR } from "@config/constants";
import {
  estimateRenderCountsFromCredits,
  SECONDS_PER_ESTIMATED_VIDEO
} from "@domains/payment/utils/estimateRenderCountsFromCredits";
import { PriceOption } from "@schemas/price";
import { formatCreditCount } from "@utils/formatCreditCount";
import { TFunction } from "i18next";

import { getCurrencySymbol } from "./getCurrencySymbol";

const PRICE_PER_SECOND_DECIMALS = 2;

export const getCreditDescriptions = (
  t: TFunction,
  creditPack: Pick<PriceOption, "credits" | "price" | "currency">
): string[] => {
  const { videos, images } = estimateRenderCountsFromCredits(
    creditPack.credits
  );
  const videoSeconds = videos * SECONDS_PER_ESTIMATED_VIDEO;
  const descriptions = [
    t("payment.credits_card.videos", {
      count: videos,
      formattedCount: formatCreditCount(videos)
    }),
    t("payment.credits_card.images", {
      count: images,
      formattedCount: formatCreditCount(images)
    })
  ];
  if (videoSeconds === 0) return descriptions;

  const pricePerSecond = creditPack.price / PRICE_CENTS_DIVISOR / videoSeconds;
  return [
    ...descriptions,
    t("payment.credits_card.price_per_second", {
      price: pricePerSecond.toFixed(PRICE_PER_SECOND_DECIMALS),
      currency: getCurrencySymbol(creditPack.currency)
    })
  ];
};
