import { SubscriptionStatus, SubscriptionType } from "@schemas/balance";
import { describe, expect, test } from "vitest";

import { doesSubscriptionAllowUnsafe } from "./doesSubscriptionAllowUnsafe";

describe("doesSubscriptionAllowUnsafe", () => {
  test("is true for an active subscription whose plan carries unsafe: true", () => {
    expect(
      doesSubscriptionAllowUnsafe({
        status: SubscriptionStatus.ACTIVE,
        features: { unsafe: true }
      })
    ).toBe(true);
  });

  test.each([
    SubscriptionStatus.CANCELED,
    SubscriptionStatus.PAST_DUE,
    SubscriptionStatus.INCOMPLETE_EXPIRED,
    null
  ])("is false for status %s even with unsafe: true", (status) => {
    expect(
      doesSubscriptionAllowUnsafe({ status, features: { unsafe: true } })
    ).toBe(false);
  });

  test("is false for an active Studio subscription without the flag", () => {
    expect(
      doesSubscriptionAllowUnsafe({
        status: SubscriptionStatus.ACTIVE,
        features: { title: SubscriptionType.UNLIMITED_STUDIO }
      })
    ).toBe(false);
  });

  test("is false when there is no subscription", () => {
    expect(doesSubscriptionAllowUnsafe(undefined)).toBe(false);
  });
});
