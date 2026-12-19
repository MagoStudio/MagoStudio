import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { useSetShortImageJob as useSetShortImageJobMutation } from "./data/useSetShortImageJob";

export const useSetShortImageJob = (projectId: string) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return useSetShortImageJobMutation(projectId, {
    onError: (error) => {
      console.error("The image's job could not be changed:", error);
      showErrorToast({
        message: t("social_media_creator.manual.images.changeFailed")
      });
    }
  });
};
