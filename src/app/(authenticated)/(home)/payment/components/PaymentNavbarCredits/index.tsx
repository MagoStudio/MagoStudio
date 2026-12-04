import { CircularProgress } from "@components/CircularProgress";
import { CreditCoin } from "@components/CreditCoin";
import { SidebarLink } from "@components/SidebarLink";
import { ROUTES } from "@config/constants";
import { useBalance } from "@domains/payment/useBalance";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { useTranslation } from "react-i18next";

export function PaymentNavbarCredits() {
  const { t } = useTranslation();
  const { data: balanceData, isLoading: isBalanceLoading } = useBalance();

  if (isBalanceLoading)
    return (
      <div className="flex items-center px-3">
        <CircularProgress
          size="sm"
          aria-label={t("status.loading_credits.label")}
        />
      </div>
    );
  if (!balanceData) return null;

  const userCreditsCount = balanceData.amount || 0;

  return (
    <SidebarLink
      href={ROUTES.PAYMENT_CREDITS}
      isCurrentPage={false}
      data-testid="credit-balance-link"
      aria-label={t("sidebar_credits.open_credits_page.label")}
      className="min-w-0"
      onClick={() =>
        trackingUtils.paymentActions.navbarBalanceClick(userCreditsCount)
      }
    >
      <CreditCoin count={userCreditsCount} variant="sm" monochrome />
    </SidebarLink>
  );
}
