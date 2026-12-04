import { ROUTES } from "@config/constants";
import { usePlansProgress } from "@domains/plan/usePlansProgress";
import { useToast } from "@store/useToast";
/* oxlint-disable custom-react/no-use-effect -- legitimate external sync: the plan settles in the backend, not from a user event, and the tabs must refetch and advance when it does */
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { SCRIPT_PROJECT_TAB_IDS } from "./constants";
import {
  describeScriptProjectRunProgress,
  ScriptProjectRunProgress
} from "./utils/describeScriptProjectRunProgress";

const RUN_POLL_INTERVAL_MS = 3000;

export type ScriptProjectRun = {
  planId: string;
  followUpPlanIds?: string[];
  advanceToTabId?: string;
  ownerTabId: string;
  sheetTokens?: string[];
  shotTimelineIds?: string[];
};

type ScriptProjectRunStartedOnProject = ScriptProjectRun & {
  projectId: string;
};

type ActiveScriptProjectRun = ScriptProjectRun &
  Pick<ScriptProjectRunProgress, "runCurrentStepToolName">;

export const useScriptProjectRun = (
  projectId: string,
  onRunAdvancesTab: (advanceToTabId: string) => void,
  recoveredRun: ScriptProjectRun | null = null
) => {
  const { t } = useTranslation();
  const { showToast, showErrorToast } = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [runsStartedOnAnyProject, setRunsStartedOnAnyProject] = useState<
    ScriptProjectRunStartedOnProject[]
  >([]);
  const projectRuns = runsStartedOnAnyProject.filter(
    (run) => run.projectId === projectId
  );
  if (
    recoveredRun &&
    !projectRuns.some(({ planId }) => planId === recoveredRun.planId)
  ) {
    setRunsStartedOnAnyProject([
      ...runsStartedOnAnyProject,
      { ...recoveredRun, projectId }
    ]);
  }
  const startedRuns = projectRuns;
  const settledPlanIdsRef = useRef(new Set<string>());
  const progressErrorReportedPlanIdsRef = useRef(new Set<string>());
  const insufficientCreditsReportedPlanIdsRef = useRef(new Set<string>());

  const mainPlansProgress = usePlansProgress(
    startedRuns.map((run) => run.planId),
    RUN_POLL_INTERVAL_MS
  );
  const followUpPlansProgress = usePlansProgress(
    startedRuns.flatMap((run) => run.followUpPlanIds ?? []),
    RUN_POLL_INTERVAL_MS
  );

  const followUpPlansProgressRangeOfEachRun = startedRuns.reduce<
    { start: number; end: number }[]
  >((ranges, run) => {
    const start = ranges.at(-1)?.end ?? 0;
    ranges.push({ start, end: start + (run.followUpPlanIds?.length ?? 0) });
    return ranges;
  }, []);
  const startedRunsWithProgress = startedRuns.map((run, runIndex) => {
    const { start, end } = followUpPlansProgressRangeOfEachRun[runIndex] ?? {
      start: 0,
      end: 0
    };
    return {
      run,
      progress: describeScriptProjectRunProgress({
        mainPlan: mainPlansProgress[runIndex],
        followUpPlans: followUpPlansProgress.slice(start, end)
      })
    };
  });

  const activeRuns: ActiveScriptProjectRun[] = startedRunsWithProgress
    .filter(({ progress }) => !progress.hasRunSettled)
    .map(({ run, progress }) => ({
      ...run,
      runCurrentStepToolName: progress.runCurrentStepToolName
    }));

  /* oxlint-disable react-you-might-not-need-an-effect/no-event-handler, react-you-might-not-need-an-effect/no-pass-data-to-parent, react-you-might-not-need-an-effect/no-pass-live-state-to-parent -- the plan settling is a backend event polled on a timer, not a user event the caller could own */
  useEffect(() => {
    for (const { run, progress } of startedRunsWithProgress) {
      const { planId } = run;

      if (progress.hasRunProgressErrored) {
        if (progressErrorReportedPlanIdsRef.current.has(planId)) continue;
        progressErrorReportedPlanIdsRef.current.add(planId);
        showErrorToast({
          message: t("script_project.run_progress_unavailable.description"),
          onRetry: () =>
            void queryClient.refetchQueries({
              queryKey: queryKeys.planProgress.byId(planId)
            })
        });
        continue;
      }

      const hasRunLeftItsCreditsPause =
        !progress.isRunPausedForInsufficientCredits &&
        insufficientCreditsReportedPlanIdsRef.current.has(planId);
      if (hasRunLeftItsCreditsPause) {
        insufficientCreditsReportedPlanIdsRef.current.delete(planId);
      }

      if (progress.isRunPausedForInsufficientCredits) {
        if (insufficientCreditsReportedPlanIdsRef.current.has(planId)) continue;
        insufficientCreditsReportedPlanIdsRef.current.add(planId);
        showToast({
          message: t(
            "script_project.run_paused_insufficient_credits.description"
          ),
          showTimer: false,
          autoDismiss: false,
          onCancel: () => router.push(ROUTES.PAYMENT_CREDITS),
          onCancelText: t("actions.buy_credits.label"),
          onSubmitText: t("actions.dismiss.label"),
          cancelActionAppearance: "primary",
          submitActionAppearance: "neutral"
        });
        continue;
      }

      if (!progress.hasRunFinished) continue;
      if (settledPlanIdsRef.current.has(planId)) continue;
      settledPlanIdsRef.current.add(planId);

      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectState.byProjectId(projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectCut.byProjectId(projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.project.byId(projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectScriptVersions.byProjectId(projectId)
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });

      if (progress.hasRunFailed) {
        showErrorToast({ message: t("script_project.run_failed.description") });
        continue;
      }

      void queryClient.invalidateQueries({ queryKey: queryKeys.plans.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRuns.all
      });
      if (run.ownerTabId === SCRIPT_PROJECT_TAB_IDS.script) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.projects.all
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.homepage.all
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.projectList.all
        });
      }
      if (run.advanceToTabId) {
        onRunAdvancesTab(run.advanceToTabId);
      }
    }
  }, [
    startedRunsWithProgress,
    router,
    projectId,
    queryClient,
    onRunAdvancesTab,
    showToast,
    showErrorToast,
    t
  ]);
  /* oxlint-enable react-you-might-not-need-an-effect/no-event-handler, react-you-might-not-need-an-effect/no-pass-data-to-parent, react-you-might-not-need-an-effect/no-pass-live-state-to-parent */

  return {
    startRun: (run: ScriptProjectRun) => {
      setRunsStartedOnAnyProject((runs) =>
        runs.some(
          ({ planId, projectId: runProjectId }) =>
            planId === run.planId && runProjectId === projectId
        )
          ? runs
          : [...runs, { ...run, projectId }]
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.plans.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bulkRendersRuns.all
      });
    },
    isRunActive: activeRuns.length > 0,
    activeRuns
  };
};
