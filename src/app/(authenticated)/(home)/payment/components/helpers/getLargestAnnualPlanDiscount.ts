import { SubscriptionType } from "@schemas/balance";
import { PriceOption } from "@schemas/price";

const ANNUAL_PLAN_TYPES: string[] = [
  SubscriptionType.UNLIMITED_PRO_ANNUAL,
  SubscriptionType.UNLIMITED_STUDIO_ANNUAL
];

export const getLargestAnnualPlanDiscount = (
  subscriptionPrices: PriceOption[] | undefined
): number =>
  Math.max(
    0,
    ...(subscriptionPrices ?? [])
      .filter(
        (price) =>
          ANNUAL_PLAN_TYPES.includes(price.features?.title ?? "") &&
          !price.features?.hidden
      )
      .map((price) => price.discount ?? 0)
  );
