import { CreditCoin } from "@components/CreditCoin";
import { SidebarLink } from "@components/SidebarLink";
import { ROUTES } from "@config/constants";
import { useBalance } from "@domains/payment/useBalance";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { useTranslation } from "react-i18next";

export const NavbarCreditBalanceLink: React.FC = () => {
  const { t } = useTranslation();
  const { data: balanceData } = useBalance();

  if (!balanceData) return null;

  const userCreditsCount = balanceData.amount || 0;

  return (
    <div className="ml-auto flex h-full shrink-0 items-center px-3">
      <SidebarLink
        href={ROUTES.PAYMENT_CREDITS}
        isCurrentPage={false}
        data-testid="navbar-credit-balance-link"
        aria-label={t("sidebar_credits.open_credits_page.label")}
        className="w-auto"
        onClick={() =>
          trackingUtils.paymentActions.navbarBalanceClick(userCreditsCount)
        }
      >
        <CreditCoin count={userCreditsCount} variant="sm" monochrome />
      </SidebarLink>
    </div>
  );
};
