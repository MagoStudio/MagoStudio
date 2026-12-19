import { useCurrentSubscription } from "@domains/payment/useCurrentSubscription";
import { useOpenNewUsersPaywall } from "@domains/payment/useOpenNewUsersPaywall";
import { isSubscriptionKnownToLackAccess } from "@domains/payment/utils/isSubscriptionKnownToLackAccess";
import {
  parseRenderSubmitError,
  RenderSubmitErrorKind
} from "@domains/renders/api/parseRenderSubmitError";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

export function useHandleRenderSubmitError(options?: {
  showRefusalToast?: (message: string) => void;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const showRefusalToast =
    options?.showRefusalToast ?? ((message: string) => showToast({ message }));
  const { doesSubscriptionGrantAccess, isLoading: isSubscriptionLoading } =
    useCurrentSubscription();
  const openNewUsersPaywall = useOpenNewUsersPaywall();
  const queryClient = useQueryClient();

  return (error: unknown): boolean => {
    const { kind, message } = parseRenderSubmitError(error);

    switch (kind) {
      case RenderSubmitErrorKind.ImageModelUnavailable:
        showRefusalToast(
          t("notifications.image_model_unavailable.description")
        );
        return true;

      case RenderSubmitErrorKind.ModeNotAvailable:
        showRefusalToast(
          t("notifications.payment_flow_unlimited_not_available.description")
        );
        return true;

      case RenderSubmitErrorKind.SubscriptionNotActive:
        showRefusalToast(
          t("notifications.payment_flow_subscription_not_active.description")
        );
        return true;

      case RenderSubmitErrorKind.DailyLimit:
      case RenderSubmitErrorKind.WeeklyLimit:
        void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
        showRefusalToast(
          kind === RenderSubmitErrorKind.DailyLimit
            ? t("notifications.payment_flow_daily_limit_reached.description")
            : t("notifications.payment_flow_weekly_limit_reached.description")
        );
        return true;

      case RenderSubmitErrorKind.InsufficientBalance:
        void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
        if (
          isSubscriptionKnownToLackAccess({
            isSubscriptionLoading,
            doesSubscriptionGrantAccess
          })
        ) {
          openNewUsersPaywall();
          return true;
        }
        showRefusalToast(
          message ?? t("notifications.payment_flow_enough_coins.description")
        );
        return true;

      case RenderSubmitErrorKind.MaxRenderCount:
        showRefusalToast(
          message ?? t("notifications.render_generation_failed.description")
        );
        return true;

      default:
        return false;
    }
  };
}
