import { Icon } from "@components/Icon";
import { Modal } from "@components/Modal";
import { Text } from "@components/Text";
import { ROUTES } from "@config/constants";
import { getDiscountedPrice } from "@domains/payment/utils/getDiscountedPrice";
import {
  formatPrice,
  formatPriceBeforeDiscount
} from "@home/payment/components/helpers/formatPrice";
import { getCurrencySymbol } from "@home/payment/components/helpers/getCurrencySymbol";
import { isFreeScenePreviewIncludedInPlan } from "@home/payment/components/helpers/isFreeScenePreviewIncludedInPlan";
import { useCreateCheckoutSession } from "@hooks/payment/useCreateCheckoutSession";
import { usePrices } from "@hooks/payment/usePrices";
import { SubscriptionType } from "@schemas/balance";
import { PriceOption } from "@schemas/price";
import { isFreePreviewPaywallOpenAtom } from "@store/atoms";
import { formatCreditCount } from "@utils/formatCreditCount";
import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { PaywallFeatureRow } from "./PaywallFeatureRow";
import { PaywallPlanCard } from "./PaywallPlanCard";

export const FreePreviewPaywall: React.FC = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useAtom(isFreePreviewPaywallOpenAtom);
  const { data: pricesData } = usePrices();
  const {
    mutate: createCheckoutSession,
    isPending: isCheckoutPending,
    isError: didCheckoutFail
  } = useCreateCheckoutSession();
  const router = useRouter();

  const close = () => setIsOpen(false);

  const findPlan = (planTitle: SubscriptionType): PriceOption | undefined =>
    pricesData?.subscription.find(
      (option) =>
        option.features?.title === planTitle &&
        isFreeScenePreviewIncludedInPlan(option.features)
    );

  const findAnnualPlanElseMonthly = (
    annualTitle: SubscriptionType,
    monthlyTitle: SubscriptionType
  ): PriceOption | undefined => findPlan(annualTitle) ?? findPlan(monthlyTitle);

  const basicPlan = findPlan(SubscriptionType.UNLIMITED_BASIC);
  const proPlan = findAnnualPlanElseMonthly(
    SubscriptionType.UNLIMITED_PRO_ANNUAL,
    SubscriptionType.UNLIMITED_PRO
  );
  const studioPlan = findAnnualPlanElseMonthly(
    SubscriptionType.UNLIMITED_STUDIO_ANNUAL,
    SubscriptionType.UNLIMITED_STUDIO
  );

  const goToPricing = () => {
    close();
    router.push(ROUTES.PRICING_PAGE);
  };

  // All current paid plans include Preview. Before offering a paid plan without it,
  // route existing subscribers to a plan change. Checkout can create a second subscription.
  const subscribe = (plan: PriceOption) =>
    createCheckoutSession(
      {
        priceId: plan.id,
        addCoupon: getDiscountedPrice(plan) !== undefined
      },
      { onSuccess: close }
    );

  const planPriceProps = (plan: PriceOption) => {
    const symbol = getCurrencySymbol(plan.currency);
    const isAnnualPlan = Boolean(plan.features?.annual);
    if (isAnnualPlan) {
      return {
        price: `${symbol}${formatPrice(plan.price)}`,
        originalPrice: plan.discount
          ? `${symbol}${formatPriceBeforeDiscount(plan.price, plan.discount)}`
          : undefined,
        priceCaption: t("free_preview_paywall.per_month_billed_yearly.label")
      };
    }
    const discount = getDiscountedPrice(plan);
    if (discount) {
      const discounted = `${symbol}${formatPrice(discount.discounted)}`;
      return {
        price: discounted,
        originalPrice: `${symbol}${formatPrice(discount.original)}`,
        priceCaption: t("new_users_paywall.discount_note.label", {
          price: discounted
        })
      };
    }
    return {
      price: `${symbol}${formatPrice(plan.price)}`,
      priceCaption: t("new_users_paywall.per_month.label")
    };
  };

  const freeScriptPreviewRow = (
    <PaywallFeatureRow
      icon={
        <Icon
          iconSet="16"
          iconName="ai-render"
          className="text-glyph-action-secondary"
        />
      }
    >
      <Text component="span" variant="md" weight="bold">
        {t("free_preview_paywall.free_script_preview_bold.label")}
      </Text>
      {t("free_preview_paywall.free_script_preview_rest.label")}
    </PaywallFeatureRow>
  );

  const monthlyCreditsRow = (plan: PriceOption) => (
    <PaywallFeatureRow
      icon={
        <Icon iconSet="pixels" iconName="credits-mono" className="h-4 w-4" />
      }
    >
      {t("free_preview_paywall.monthly_credits.label", {
        credits: formatCreditCount(plan.credits)
      })}
    </PaywallFeatureRow>
  );

  const basic = basicPlan ? planPriceProps(basicPlan) : undefined;
  const pro = proPlan ? planPriceProps(proPlan) : undefined;
  const studio = studioPlan ? planPriceProps(studioPlan) : undefined;

  return (
    <Modal
      open={isOpen}
      onClose={close}
      enterAnimation
      surfaceClassName="bg-transparent bg-gradient-200 shadow-[0px_-1px_0px_0px_rgba(87,97,255,0.8)]"
      contentClassName="px-8 pt-12 pb-14"
      widthClassName="w-screen lg:w-[min(1392px,90vw)]"
      unlimitedTitleHeight
      titleContent={
        <div className="flex flex-col items-center gap-3">
          <Text
            component="h2"
            weight="normal"
            align="center"
            color="glyph-primary-on-pic"
            className="mx-auto block max-w-[604px] font-syne text-[40px] leading-[44px] tracking-[-0.4px]"
          >
            {t("free_preview_paywall.title.label")}
          </Text>
          <Text variant="lg" align="center" color="glyph-secondary">
            {t("free_preview_paywall.subtitle.label")}
          </Text>
        </div>
      }
    >
      {didCheckoutFail && (
        <div role="alert">
          <Text align="center" color="glyph-error">
            {t("notifications.payment_flow_checkout_session_error.description")}
          </Text>
        </div>
      )}
      <div
        className="flex w-full flex-col items-stretch gap-4 pt-5 md:flex-row"
        data-testid="free-preview-paywall"
      >
        <PaywallPlanCard
          name={t("new_users_paywall.free.name.label")}
          subtitle={t("free_preview_paywall.free.subtitle.label")}
          price={t("new_users_paywall.free.price.label")}
          priceCaption={t("new_users_paywall.per_month.label")}
          currentPlanLabel={t("free_preview_paywall.current_plan.label")}
          features={
            <div className="mx-auto flex w-fit flex-col gap-3">
              <PaywallFeatureRow
                icon={<Icon iconSet="16" iconName="cross" />}
                isFeatureMissing
              >
                {t("free_preview_paywall.free.no_free_script_preview.label")}
              </PaywallFeatureRow>
              <PaywallFeatureRow
                icon={
                  <Icon
                    iconSet="pixels"
                    iconName="credits-mono"
                    className="h-4 w-4"
                  />
                }
              >
                {t("new_users_paywall.free.line_1.label")}
              </PaywallFeatureRow>
            </div>
          }
          testId="free-preview-paywall-card-free"
        />

        {basicPlan && basic && (
          <PaywallPlanCard
            name={t("free_preview_paywall.basic.name.label")}
            subtitle={t("free_preview_paywall.basic.subtitle.label")}
            price={basic.price}
            originalPrice={basic.originalPrice}
            priceCaption={basic.priceCaption}
            features={
              <div className="mx-auto flex w-fit flex-col gap-3">
                {freeScriptPreviewRow}
                {monthlyCreditsRow(basicPlan)}
              </div>
            }
            ctaLabel={t("new_users_paywall.subscribe.label")}
            onCtaPress={() => subscribe(basicPlan)}
            isCtaDisabled={isCheckoutPending}
            learnMoreLabel={t("new_users_paywall.learn_more.label")}
            onLearnMorePress={goToPricing}
            testId="free-preview-paywall-card-basic"
          />
        )}

        {proPlan && pro && (
          <PaywallPlanCard
            name={t("new_users_paywall.pro.name.label")}
            subtitle={t("new_users_paywall.pro.subtitle.label")}
            price={pro.price}
            originalPrice={pro.originalPrice}
            priceCaption={pro.priceCaption}
            features={
              <div className="mx-auto flex w-fit flex-col gap-3">
                {freeScriptPreviewRow}
                {monthlyCreditsRow(proPlan)}
              </div>
            }
            ctaLabel={t("new_users_paywall.subscribe.label")}
            onCtaPress={() => subscribe(proPlan)}
            isCtaDisabled={isCheckoutPending}
            learnMoreLabel={t("new_users_paywall.learn_more.label")}
            onLearnMorePress={goToPricing}
            testId="free-preview-paywall-card-pro"
          />
        )}

        {studioPlan && studio && (
          <PaywallPlanCard
            name={t("new_users_paywall.studio.name.label")}
            subtitle={t("new_users_paywall.studio.subtitle.label")}
            price={studio.price}
            originalPrice={studio.originalPrice}
            priceCaption={studio.priceCaption}
            features={
              <div className="mx-auto flex w-fit flex-col gap-3">
                {freeScriptPreviewRow}
                {monthlyCreditsRow(studioPlan)}
              </div>
            }
            ctaLabel={t("new_users_paywall.subscribe.label")}
            onCtaPress={() => subscribe(studioPlan)}
            isCtaDisabled={isCheckoutPending}
            learnMoreLabel={t("new_users_paywall.learn_more.label")}
            onLearnMorePress={goToPricing}
            highlighted
            bestOfferLabel={t("new_users_paywall.best_offer.label")}
            testId="free-preview-paywall-card-studio"
          />
        )}
      </div>
    </Modal>
  );
};
