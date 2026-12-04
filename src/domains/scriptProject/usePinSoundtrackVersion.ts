import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { usePinSoundtrackVersion as usePinSoundtrackVersionMutation } from "./data/usePinSoundtrackVersion";
import { readSoundtrackRequestErrorMessage } from "./utils/readSoundtrackRequestErrorMessage";

export const usePinSoundtrackVersion = () => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return usePinSoundtrackVersionMutation({
    onError: (error) =>
      showErrorToast({
        message:
          readSoundtrackRequestErrorMessage(error) ??
          t("script_project.soundtrack.pin_failed.label")
      })
  });
};
