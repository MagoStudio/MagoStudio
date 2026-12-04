import { Alert } from "@components/Alert";
import { MainButton } from "@components/MainButton";
import { ROUTES } from "@config/constants";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { useTranslation } from "react-i18next";

export const GenerateVideoNotEnoughCreditsAlert: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Alert
      color="element-tertiary"
      canClose={false}
      actions={
        <MainButton
          href={ROUTES.PAYMENT_CREDITS}
          onPress={() => trackingUtils.paymentActions.addCreditsButtonClicked()}
        >
          {t("notifications.payment_flow_enough_coins.buy_credits")}
        </MainButton>
      }
    >
      {t("generate_video_page.not_enough_credits.description")}
    </Alert>
  );
};
