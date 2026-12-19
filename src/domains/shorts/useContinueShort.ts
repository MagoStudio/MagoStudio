import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { useContinueShort as useContinueShortMutation } from "./data/useContinueShort";

export const useContinueShort = (projectId: string) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return useContinueShortMutation(projectId, {
    onError: (error) => {
      console.error("The short could not go on to its next step:", error);
      showErrorToast({
        message: t("social_media_creator.manual.continueFailed")
      });
    }
  });
};
