import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { useDeleteSoundtrackVersion as useDeleteSoundtrackVersionMutation } from "./data/useDeleteSoundtrackVersion";
import { readSoundtrackRequestErrorMessage } from "./utils/readSoundtrackRequestErrorMessage";

export const useDeleteSoundtrackVersion = () => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return useDeleteSoundtrackVersionMutation({
    onError: (error) =>
      showErrorToast({
        message:
          readSoundtrackRequestErrorMessage(error) ??
          t("script_project.soundtrack.delete_failed.label")
      })
  });
};
