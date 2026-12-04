import { ROUTES } from "@config/constants";
import { useToast } from "@store/useToast";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { ComposeSoundtrackRequest } from "./api/postProjectSoundtrack";
import { useComposeSoundtrack as useComposeSoundtrackMutation } from "./data/useComposeSoundtrack";
import { classifySoundtrackComposeRefusal } from "./utils/classifySoundtrackComposeRefusal";
import { readSoundtrackRequestErrorMessage } from "./utils/readSoundtrackRequestErrorMessage";

type Params = {
  onEditRejectedPrompt: (rejectedRequest: ComposeSoundtrackRequest) => void;
};

export const useComposeSoundtrack = ({ onEditRejectedPrompt }: Params) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { showToast, showErrorToast } = useToast();

  const composeSoundtrackMutation = useComposeSoundtrackMutation({
    onError: (error, request) => {
      const refusal = classifySoundtrackComposeRefusal(error);
      const backendMessage = readSoundtrackRequestErrorMessage(error);

      if (refusal === "insufficientCredits") {
        showToast({
          message: t(
            "script_project.soundtrack_insufficient_credits.description"
          ),
          showTimer: false,
          autoDismiss: false,
          onCancel: () => router.push(ROUTES.PAYMENT_CREDITS),
          onCancelText: t("actions.buy_credits.label"),
          onSubmitText: t("actions.dismiss.label"),
          cancelActionAppearance: "primary",
          submitActionAppearance: "neutral"
        });
        return;
      }

      if (refusal === "promptRejected") {
        showToast({
          message: t("script_project.soundtrack_prompt_refused.description"),
          showTimer: false,
          autoDismiss: false,
          onCancel: () => onEditRejectedPrompt(request),
          onCancelText: t("script_project.soundtrack_edit_prompt_button.label"),
          onSubmitText: t("actions.dismiss.label"),
          cancelActionAppearance: "neutral",
          submitActionAppearance: "neutral"
        });
        return;
      }

      showErrorToast({
        message:
          backendMessage ??
          t("script_project.soundtrack_generation_failed.description"),
        onRetry: () => composeSoundtrackMutation.mutate(request)
      });
    }
  });

  return composeSoundtrackMutation;
};
