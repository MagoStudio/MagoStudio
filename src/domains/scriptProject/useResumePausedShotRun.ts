import { ROUTES } from "@config/constants";
import { useIsBulkRendersRunResuming } from "@domains/bulkRendersRun/useIsBulkRendersRunResuming";
import { useResumeBulkRendersRun } from "@domains/bulkRendersRun/useResumeBulkRendersRun";
import { useBalance } from "@domains/payment/useBalance";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { useReportScriptProjectFailure } from "./useReportScriptProjectFailure";
import { isEngineUnavailableError } from "./utils/isEngineUnavailableError";
import { isResumeRefusedBecauseRunIsNoLongerPaused } from "./utils/isResumeRefusedBecauseRunIsNoLongerPaused";

export const useResumePausedShotRun = ({
  projectId,
  pausedRunId,
  estimatedCreditsToFinishPausedRun
}: {
  projectId: string;
  pausedRunId: string;
  estimatedCreditsToFinishPausedRun: number | undefined;
}) => {
  const { t } = useTranslation();
  const { showToast, showErrorToast } = useToast();
  const reportFailure = useReportScriptProjectFailure();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate: resumeBulkRendersRun } = useResumeBulkRendersRun();
  const isResumingPausedShotRun = useIsBulkRendersRunResuming(pausedRunId);
  const { data: balance } = useBalance();

  const isBalanceKnownToBeShort =
    balance !== undefined &&
    estimatedCreditsToFinishPausedRun !== undefined &&
    balance.amount < estimatedCreditsToFinishPausedRun;

  const resumePausedShotRun = () => {
    if (isBalanceKnownToBeShort) {
      showToast({
        message: t(
          "bulk_rendering.panel_row_resume_insufficient_credits.description"
        ),
        showTimer: false,
        autoDismiss: false,
        onSubmit: () => router.push(ROUTES.PAYMENT_CREDITS),
        onSubmitText: t("actions.buy_credits.label"),
        submitActionAppearance: "primary",
        onCancelText: t("actions.dismiss.label"),
        cancelActionAppearance: "neutral"
      });
      return;
    }

    resumeBulkRendersRun(
      { bulkRunId: pausedRunId, projectId },
      {
        onError: (error) => {
          if (isResumeRefusedBecauseRunIsNoLongerPaused(error)) {
            void queryClient.invalidateQueries({
              queryKey: queryKeys.bulkRendersRuns.byProjectId(projectId)
            });
            return;
          }
          if (isEngineUnavailableError(error)) {
            showErrorToast({
              message: t(
                "script_project.resume_paused_shot_engine_unavailable.description"
              )
            });
            return;
          }
          reportFailure(
            error,
            t("notifications.bulk_renders_run_resume_failed.description"),
            resumePausedShotRun
          );
        }
      }
    );
  };

  return { resumePausedShotRun, isResumingPausedShotRun };
};
