import { useHandleRenderSubmitError } from "@domains/renders/useHandleRenderSubmitError";
import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { useUpscaleShortVideo as useUpscaleShortVideoMutation } from "./data/useUpscaleShortVideo";

export const useUpscaleShortVideo = (projectId: string) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();
  const handleRenderSubmitError = useHandleRenderSubmitError();

  return useUpscaleShortVideoMutation(projectId, {
    onError: (error) => {
      const isUpscaleErrorAlreadyShown = handleRenderSubmitError(error);
      if (isUpscaleErrorAlreadyShown) return;
      showErrorToast({
        message: t("script_project.upscale_shots_failed.description")
      });
    }
  });
};
