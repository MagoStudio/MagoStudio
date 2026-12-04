import { LatestSubscription, SubscriptionStatus } from "@schemas/balance";

export const doesSubscriptionAllowUnsafe = (
  subscription: Pick<LatestSubscription, "status" | "features"> | undefined
): boolean =>
  subscription?.status === SubscriptionStatus.ACTIVE &&
  subscription.features?.unsafe === true;
