import { useCurrentSubscription } from "@domains/payment/useCurrentSubscription";
import { doesSubscriptionAllowUnsafe } from "@domains/payment/utils/doesSubscriptionAllowUnsafe";

export const useDoesSubscriptionAllowUnsafe = (): boolean => {
  const { subscription } = useCurrentSubscription();
  return doesSubscriptionAllowUnsafe(subscription);
};
