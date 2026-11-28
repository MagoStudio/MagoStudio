import { useToast } from "@store/useToast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { isLocalShotsSetupReady } from "../utils/isLocalShotsSetupReady";

export const useConfirmLocalShotsSetupBeforeRender = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showErrorToast } = useToast();
  const confirmation = useMutation({
    mutationFn: async (steps: number) =>
      isLocalShotsSetupReady(
        await window.mago.comfy.scriptSetupStatus({ forceRefresh: true }),
        steps
      ),
    onSuccess: (isLocalShotsSetupConfirmed) => {
      if (!isLocalShotsSetupConfirmed)
        showErrorToast({
          message: t("localSetup.localRenderBlocked.setupUnfinished")
        });
    },
    onError: (error) => showErrorToast({ message: error.message }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["local-script-setup"] })
  });
  const confirmLocalShotsSetupBeforeRender = async (steps: number) => {
    try {
      return await confirmation.mutateAsync(steps);
    } catch {
      return false;
    }
  };
  return {
    confirmLocalShotsSetupBeforeRender,
    isConfirmingLocalShotsSetup: confirmation.isPending
  };
};
