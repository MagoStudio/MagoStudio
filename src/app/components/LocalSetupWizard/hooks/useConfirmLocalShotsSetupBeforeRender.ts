import { useToast } from "@store/useToast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { type MiniMaxH3Speedup } from "../../../../../desktop/shared/minimaxH3Speedups";
import type { MiniMaxH3StepLoraSteps } from "../../../../../desktop/shared/minimaxH3StepLoras";
import { isLocalShotsSetupReady } from "../utils/isLocalShotsSetupReady";

export const useConfirmLocalShotsSetupBeforeRender = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showErrorToast } = useToast();
  const confirmation = useMutation({
    mutationFn: async (
      steps: MiniMaxH3StepLoraSteps | MiniMaxH3Speedup | "model_settings"
    ) =>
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
  const confirmLocalShotsSetupBeforeRender = async (
    steps: MiniMaxH3StepLoraSteps | MiniMaxH3Speedup | "model_settings"
  ) => {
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
