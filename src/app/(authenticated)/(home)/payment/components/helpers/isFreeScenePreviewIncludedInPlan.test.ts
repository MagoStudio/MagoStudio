import { SubscriptionType } from "@schemas/balance";
import { describe, expect, test } from "vitest";

import { isFreeScenePreviewIncludedInPlan } from "./isFreeScenePreviewIncludedInPlan";

describe("isFreeScenePreviewIncludedInPlan", () => {
  test("is true when the plan carries free_scene_preview: true", () => {
    expect(isFreeScenePreviewIncludedInPlan({ free_scene_preview: true })).toBe(
      true
    );
  });

  test.each([
    [{ free_scene_preview: false }],
    [{ title: SubscriptionType.UNLIMITED_STUDIO }],
    [{}],
    [undefined]
  ])("is false for %j", (planFeatures) => {
    expect(isFreeScenePreviewIncludedInPlan(planFeatures)).toBe(false);
  });
});
