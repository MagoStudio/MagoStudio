import { useFetchBalance } from "@domains/payment/data/useFetchBalance";
import { overrideBalanceSubscription } from "@domains/payment/utils/overrideBalanceSubscription";
import { formatSubscriptionDate } from "@home/payment/components/helpers/formatSubscriptionDate";
import { getCurrentPlanType } from "@home/payment/components/helpers/getCurrentPlanType";
import { usePrices } from "@hooks/payment/usePrices";
import { useSubscriptionOverride } from "@hooks/useSubscriptionOverride";
import { Balance } from "@schemas/balance";

import { BalanceWithComputedFields } from "./interface";

export function useBalance<T = BalanceWithComputedFields>(
  customSelect?: (data: BalanceWithComputedFields) => T
) {
  const { subscriptionOverride, mockZeroCreditsOverride } =
    useSubscriptionOverride();
  const { data: pricesData } = usePrices({
    enabled: subscriptionOverride !== null
  });

  const select = (data: Balance): T => {
    const subscription = data.latest_subscription;
    const currentPlanType = getCurrentPlanType(subscription);

    const baseResult: BalanceWithComputedFields = {
      ...data,
      latest_subscription: {
        ...subscription,
        formattedExpirationDate: subscription.current_period_end
          ? formatSubscriptionDate(subscription.current_period_end)
          : ""
      },
      currentPlanType
    };

    const resultWithSubscriptionOverride = subscriptionOverride
      ? overrideBalanceSubscription(
          baseResult,
          subscriptionOverride,
          pricesData?.subscription
        )
      : baseResult;
    const effectiveResult = mockZeroCreditsOverride
      ? { ...resultWithSubscriptionOverride, amount: 0 }
      : resultWithSubscriptionOverride;

    return customSelect
      ? customSelect(effectiveResult)
      : (effectiveResult as unknown as T);
  };
  return useFetchBalance(select);
}
