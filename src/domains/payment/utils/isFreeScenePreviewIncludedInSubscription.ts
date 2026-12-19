import { LatestSubscription, SubscriptionStatus } from "@schemas/balance";

export const isFreeScenePreviewIncludedInSubscription = (
  subscription: Pick<LatestSubscription, "status" | "features"> | undefined
): boolean =>
  subscription?.status === SubscriptionStatus.ACTIVE &&
  subscription.features?.free_scene_preview === true;
