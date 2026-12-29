import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

export const useSignInToMagoCloud = () => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return () => {
    void window.mago.account.signOut().catch(() => {
      showErrorToast({
        message: t("notifications.cloud_sign_in_failed.description")
      });
    });
  };
};
