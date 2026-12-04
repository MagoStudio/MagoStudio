import { SubscriptionType } from "@schemas/balance";
import { PaymentType, PriceOption } from "@schemas/price";
import { describe, expect, test } from "vitest";

import { getLargestAnnualPlanDiscount } from "./getLargestAnnualPlanDiscount";

const buildPrice = (
  title: SubscriptionType,
  discount: number,
  hidden = false
): PriceOption => ({
  id: `price-${title}-${discount}`,
  payment_type: PaymentType.SUBSCRIPTION,
  price: 1000,
  currency: "eur",
  credits: 1000,
  discount,
  features: { title, hidden }
});

describe("getLargestAnnualPlanDiscount", () => {
  test("returns the largest discount among the annual plans", () => {
    expect(
      getLargestAnnualPlanDiscount([
        buildPrice(SubscriptionType.UNLIMITED_PRO_ANNUAL, 30),
        buildPrice(SubscriptionType.UNLIMITED_STUDIO_ANNUAL, 50)
      ])
    ).toBe(50);
  });

  test("ignores monthly plans", () => {
    expect(
      getLargestAnnualPlanDiscount([
        buildPrice(SubscriptionType.UNLIMITED_PRO, 80),
        buildPrice(SubscriptionType.UNLIMITED_PRO_ANNUAL, 30)
      ])
    ).toBe(30);
  });

  test("ignores hidden annual plans", () => {
    expect(
      getLargestAnnualPlanDiscount([
        buildPrice(SubscriptionType.UNLIMITED_STUDIO_ANNUAL, 70, true),
        buildPrice(SubscriptionType.UNLIMITED_PRO_ANNUAL, 30)
      ])
    ).toBe(30);
  });

  test("is 0 when there is no annual plan or no prices", () => {
    expect(
      getLargestAnnualPlanDiscount([
        buildPrice(SubscriptionType.UNLIMITED_PRO, 30)
      ])
    ).toBe(0);
    expect(getLargestAnnualPlanDiscount(undefined)).toBe(0);
  });
});
