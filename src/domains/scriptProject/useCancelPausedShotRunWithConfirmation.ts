import { fetchBulkRendersRunProgress } from "@domains/bulkRendersRun/fetchBulkRendersRunProgress";
import { useCancelBulkRendersRun } from "@domains/bulkRendersRun/useCancelBulkRendersRun";
import { useIsBulkRendersRunCancelling } from "@domains/bulkRendersRun/useIsBulkRendersRunCancelling";
import { useMountEffect } from "@hooks/useMountEffect";
import { pausedRunIdsWithOpenCancelConfirmationAtom } from "@store/atoms/pausedRunIdsWithOpenCancelConfirmationAtom";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { useReportScriptProjectFailure } from "./useReportScriptProjectFailure";

export const useCancelPausedShotRunWithConfirmation = ({
  projectId,
  pausedRunId,
  pausedShotCountInRun
}: {
  projectId: string;
  pausedRunId: string;
  pausedShotCountInRun: number;
}) => {
  const { t } = useTranslation();
  const { showToast, hideToast } = useToast();
  const reportFailure = useReportScriptProjectFailure();
  const queryClient = useQueryClient();
  const { mutateAsync: cancelBulkRendersRun } = useCancelBulkRendersRun();
  const isCancelRequestInFlight = useIsBulkRendersRunCancelling(pausedRunId);
  const [isCheckingRunIsStillPaused, setIsCheckingRunIsStillPaused] =
    useState(false);
  const [
    pausedRunIdsWithOpenCancelConfirmation,
    setPausedRunIdsWithOpenCancelConfirmation
  ] = useAtom(pausedRunIdsWithOpenCancelConfirmationAtom);
  const openConfirmationToastIdRef = useRef<string | null>(null);

  const markCancelConfirmationClosed = () => {
    openConfirmationToastIdRef.current = null;
    setPausedRunIdsWithOpenCancelConfirmation((runIds) => {
      const remainingRunIds = new Set(runIds);
      remainingRunIds.delete(pausedRunId);
      return remainingRunIds;
    });
  };

  useMountEffect(() => () => {
    if (!openConfirmationToastIdRef.current) return;
    hideToast(openConfirmationToastIdRef.current);
    markCancelConfirmationClosed();
  });

  const explainRunIsNoLongerPaused = () =>
    showToast({
      message: t(
        "script_project.cancel_paused_shot_run_no_longer_paused.description"
      ),
      showTimer: false,
      autoDismiss: false,
      onSubmitText: t("actions.dismiss.label"),
      submitActionAppearance: "neutral"
    });

  const cancelPausedShotRunIfStillPaused = async () => {
    markCancelConfirmationClosed();
    setIsCheckingRunIsStillPaused(true);
    try {
      const run = await fetchBulkRendersRunProgress(pausedRunId);
      if (run.id !== pausedRunId || run.status !== "PAUSED") {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.bulkRendersRuns.byProjectId(projectId)
        });
        explainRunIsNoLongerPaused();
        return;
      }
      await cancelBulkRendersRun({ bulkRunId: pausedRunId, projectId });
    } catch (error) {
      reportFailure(
        error,
        t("notifications.bulk_renders_run_cancel_failed.description"),
        () => void cancelPausedShotRunIfStillPaused()
      );
    } finally {
      setIsCheckingRunIsStillPaused(false);
    }
  };

  const requestCancelPausedShotRun = () => {
    const isConfirmationAlreadyOpenForRun =
      pausedRunIdsWithOpenCancelConfirmation.has(pausedRunId);
    if (isConfirmationAlreadyOpenForRun) return;

    setPausedRunIdsWithOpenCancelConfirmation(
      (runIds) => new Set([...runIds, pausedRunId])
    );
    openConfirmationToastIdRef.current = showToast({
      message: t("script_project.cancel_paused_shot_confirmation.description", {
        count: pausedShotCountInRun
      }),
      showTimer: false,
      autoDismiss: false,
      onSubmit: () => void cancelPausedShotRunIfStillPaused(),
      onSubmitText: t(
        "script_project.cancel_paused_shot_confirmation_submit_button.label"
      ),
      submitActionAppearance: "danger",
      onCancel: markCancelConfirmationClosed,
      onClose: markCancelConfirmationClosed,
      onCancelText: t(
        "script_project.cancel_paused_shot_confirmation_keep_button.label"
      ),
      cancelActionAppearance: "neutral"
    });
  };

  const isCancellingPausedShotRun =
    isCheckingRunIsStillPaused || isCancelRequestInFlight;

  return { requestCancelPausedShotRun, isCancellingPausedShotRun };
};
