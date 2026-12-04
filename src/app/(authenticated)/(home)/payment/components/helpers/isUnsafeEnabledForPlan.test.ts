import { SubscriptionType } from "@schemas/balance";
import { describe, expect, test } from "vitest";

import { isUnsafeEnabledForPlan } from "./isUnsafeEnabledForPlan";

describe("isUnsafeEnabledForPlan", () => {
  test("is true when the plan carries unsafe: true", () => {
    expect(isUnsafeEnabledForPlan({ unsafe: true })).toBe(true);
  });

  test.each([
    [{ unsafe: false }],
    [{ title: SubscriptionType.UNLIMITED_STUDIO }],
    [{}],
    [undefined]
  ])("is false for %j", (planFeatures) => {
    expect(isUnsafeEnabledForPlan(planFeatures)).toBe(false);
  });

  test("ignores the plan title", () => {
    expect(
      isUnsafeEnabledForPlan({ title: SubscriptionType.UNLIMITED_STUDIO })
    ).toBe(false);
    expect(
      isUnsafeEnabledForPlan({
        title: SubscriptionType.UNLIMITED_PRO,
        unsafe: true
      })
    ).toBe(true);
  });
});
