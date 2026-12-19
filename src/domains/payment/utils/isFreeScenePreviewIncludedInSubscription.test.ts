import { SubscriptionStatus, SubscriptionType } from "@schemas/balance";
import { describe, expect, test } from "vitest";

import { isFreeScenePreviewIncludedInSubscription } from "./isFreeScenePreviewIncludedInSubscription";

describe("isFreeScenePreviewIncludedInSubscription", () => {
  test("is true for an active subscription whose plan carries free_scene_preview: true", () => {
    expect(
      isFreeScenePreviewIncludedInSubscription({
        status: SubscriptionStatus.ACTIVE,
        features: { free_scene_preview: true }
      })
    ).toBe(true);
  });

  test.each([
    SubscriptionStatus.CANCELED,
    SubscriptionStatus.PAST_DUE,
    SubscriptionStatus.INCOMPLETE_EXPIRED,
    null
  ])("is false for status %s even with free_scene_preview: true", (status) => {
    expect(
      isFreeScenePreviewIncludedInSubscription({
        status,
        features: { free_scene_preview: true }
      })
    ).toBe(false);
  });

  test("is false for an active Studio subscription without the flag", () => {
    expect(
      isFreeScenePreviewIncludedInSubscription({
        status: SubscriptionStatus.ACTIVE,
        features: { title: SubscriptionType.UNLIMITED_STUDIO }
      })
    ).toBe(false);
  });

  test("is false when there is no subscription", () => {
    expect(isFreeScenePreviewIncludedInSubscription(undefined)).toBe(false);
  });
});
