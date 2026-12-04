import { i18n } from "@config/i18n";
import { getQueryClient } from "@config/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useScriptProjectRun } from "./useScriptProjectRun";

type PlanProgressSummary = {
  status: string;
  progress_pct: number;
  completed_steps: number;
  total_steps: number;
  error?: { message: string };
};

const plansProgress = vi.hoisted(() => ({
  byPlanId: new Map<
    string,
    {
      isError: boolean;
      progress: PlanProgressSummary | undefined;
    }
  >()
}));
vi.mock("@domains/plan/usePlansProgress", () => ({
  usePlansProgress: (planIds: string[]) =>
    planIds.map(
      (planId) =>
        plansProgress.byPlanId.get(planId) ?? {
          isError: false,
          progress: undefined
        }
    )
}));

const reportPlanProgress = (planId: string, progress: PlanProgressSummary) =>
  plansProgress.byPlanId.set(planId, {
    isError: false,
    progress
  });

const reportPlanStatus = (planId: string, status: string) =>
  reportPlanProgress(planId, {
    status,
    progress_pct: 0,
    completed_steps: 0,
    total_steps: 1
  });

const toast = vi.hoisted(() => ({
  showToast: vi.fn(),
  showErrorToast: vi.fn()
}));
vi.mock("@store/useToast", () => ({
  useToast: () => ({
    showToast: toast.showToast,
    showErrorToast: toast.showErrorToast
  })
}));

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const PROJECT_ID = "project-1";

const pausedForCredits = {
  status: "PAUSED",
  progress_pct: 25,
  completed_steps: 1,
  total_steps: 4,
  error: { message: "Insufficient balance" }
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={i18n}>
    <QueryClientProvider client={getQueryClient()}>
      {children}
    </QueryClientProvider>
  </I18nextProvider>
);

describe("useScriptProjectRun", () => {
  beforeEach(() => {
    plansProgress.byPlanId.clear();
    toast.showErrorToast.mockClear();
    toast.showToast.mockClear();
    router.push.mockClear();
  });

  it("shows the not-enough-credits toast once per run, with no timer and Buy credits plus Dismiss", () => {
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, vi.fn()),
      { wrapper }
    );

    act(() => {
      result.current.startRun({
        planId: "plan-paused",
        advanceToTabId: "assets",
        ownerTabId: "script"
      });
    });
    reportPlanProgress("plan-paused", pausedForCredits);
    rerender();
    rerender();

    expect(toast.showToast).toHaveBeenCalledTimes(1);
    const shownToast = toast.showToast.mock.calls[0]![0];
    expect(shownToast).toMatchObject({
      showTimer: false,
      autoDismiss: false,
      onCancelText: i18n.t("actions.buy_credits.label"),
      onSubmitText: i18n.t("actions.dismiss.label")
    });
    expect(router.push).not.toHaveBeenCalled();

    shownToast.onCancel();
    expect(router.push).toHaveBeenCalledWith("/payment/?tab=credits");
  });

  it("stops counting a credits-paused run as busy, and toasts again if the same run pauses a second time", () => {
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, vi.fn()),
      { wrapper }
    );
    act(() => {
      result.current.startRun({
        planId: "plan-paused-twice",
        advanceToTabId: "assets",
        ownerTabId: "script"
      });
    });

    reportPlanProgress("plan-paused-twice", pausedForCredits);
    rerender();
    expect(result.current.isRunActive).toBe(false);

    reportPlanStatus("plan-paused-twice", "RUNNING");
    rerender();
    expect(result.current.isRunActive).toBe(true);

    reportPlanProgress("plan-paused-twice", pausedForCredits);
    rerender();
    expect(toast.showToast).toHaveBeenCalledTimes(2);
  });

  it.each(["assets", "shots"])(
    "keeps the current tab when a %s run completes",
    (ownerTabId) => {
      const onRunAdvancesTab = vi.fn();
      const { result, rerender } = renderHook(
        () => useScriptProjectRun(PROJECT_ID, onRunAdvancesTab),
        { wrapper }
      );
      act(() => {
        result.current.startRun({ planId: "plan-1", ownerTabId });
      });
      reportPlanStatus("plan-1", "COMPLETED");
      rerender();
      expect(result.current.isRunActive).toBe(false);
      expect(onRunAdvancesTab).not.toHaveBeenCalled();
    }
  );

  it("advances the tab when the run completes", () => {
    const onRunAdvancesTab = vi.fn();
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, onRunAdvancesTab),
      { wrapper }
    );

    act(() => {
      result.current.startRun({
        planId: "plan-1",
        advanceToTabId: "assets",
        ownerTabId: "script"
      });
    });
    rerender();

    reportPlanStatus("plan-1", "COMPLETED");
    rerender();

    expect(onRunAdvancesTab).toHaveBeenCalledWith("assets");
    expect(toast.showErrorToast).not.toHaveBeenCalled();
  });

  it("does not advance the tab and reports the failure when the run fails", () => {
    const onRunAdvancesTab = vi.fn();
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, onRunAdvancesTab),
      { wrapper }
    );

    act(() => {
      result.current.startRun({
        planId: "plan-1",
        advanceToTabId: "assets",
        ownerTabId: "script"
      });
    });
    rerender();

    reportPlanStatus("plan-1", "FAILED");
    rerender();

    expect(onRunAdvancesTab).not.toHaveBeenCalled();
    expect(toast.showErrorToast).toHaveBeenCalledWith({
      message: expect.any(String)
    });
  });

  it("does not advance the tab and reports the failure when the run is cancelled", () => {
    const onRunAdvancesTab = vi.fn();
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, onRunAdvancesTab),
      { wrapper }
    );

    act(() => {
      result.current.startRun({
        planId: "plan-1",
        advanceToTabId: "assets",
        ownerTabId: "script"
      });
    });
    rerender();

    reportPlanStatus("plan-1", "CANCELLED");
    rerender();

    expect(onRunAdvancesTab).not.toHaveBeenCalled();
    expect(toast.showErrorToast).toHaveBeenCalled();
  });

  it("stays active until every follow-up plan of the press has finished", () => {
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, vi.fn()),
      { wrapper }
    );
    act(() => {
      result.current.startRun({
        planId: "render",
        followUpPlanIds: ["voices-a", "voices-b"],
        ownerTabId: "shots"
      });
    });
    reportPlanStatus("render", "COMPLETED");
    reportPlanStatus("voices-a", "COMPLETED");
    reportPlanStatus("voices-b", "RUNNING");
    rerender();

    expect(result.current.isRunActive).toBe(true);

    reportPlanStatus("voices-b", "COMPLETED");
    rerender();

    expect(result.current.isRunActive).toBe(false);
    expect(toast.showErrorToast).not.toHaveBeenCalled();
  });

  it("reports the failure of a follow-up plan once the press has settled", () => {
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, vi.fn()),
      { wrapper }
    );
    act(() => {
      result.current.startRun({
        planId: "voices-a",
        followUpPlanIds: ["voices-b"],
        ownerTabId: "shots"
      });
    });
    reportPlanStatus("voices-a", "COMPLETED");
    reportPlanStatus("voices-b", "FAILED");
    rerender();

    expect(result.current.isRunActive).toBe(false);
    expect(toast.showErrorToast).toHaveBeenCalledWith({
      message: expect.any(String)
    });
  });

  it("keeps tracking the first run after a second run starts, and reports its failure", () => {
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, vi.fn()),
      { wrapper }
    );
    act(() => {
      result.current.startRun({ planId: "scenes", ownerTabId: "shots" });
    });
    reportPlanStatus("scenes", "RUNNING");
    rerender();
    act(() => {
      result.current.startRun({ planId: "assets", ownerTabId: "assets" });
    });
    reportPlanStatus("assets", "RUNNING");
    rerender();

    expect(result.current.activeRuns.map((run) => run.planId)).toEqual([
      "scenes",
      "assets"
    ]);

    reportPlanStatus("scenes", "FAILED");
    rerender();

    expect(toast.showErrorToast).toHaveBeenCalledWith({
      message: expect.any(String)
    });
    expect(result.current.activeRuns.map((run) => run.planId)).toEqual([
      "assets"
    ]);
    expect(result.current.isRunActive).toBe(true);
  });

  it("settles each run's follow-up plans with that run only", () => {
    const { result, rerender } = renderHook(
      () => useScriptProjectRun(PROJECT_ID, vi.fn()),
      { wrapper }
    );
    act(() => {
      result.current.startRun({
        planId: "first",
        followUpPlanIds: ["first-voices"],
        ownerTabId: "shots"
      });
    });
    act(() => {
      result.current.startRun({
        planId: "second",
        followUpPlanIds: ["second-voices"],
        ownerTabId: "shots"
      });
    });
    reportPlanStatus("first", "COMPLETED");
    reportPlanStatus("first-voices", "COMPLETED");
    reportPlanStatus("second", "COMPLETED");
    reportPlanStatus("second-voices", "RUNNING");
    rerender();

    expect(result.current.activeRuns.map((run) => run.planId)).toEqual([
      "second"
    ]);
  });

  it("tracks only the open project's runs, and resumes a project's runs when it is reopened", () => {
    const onRunAdvancesTab = vi.fn();
    const { result, rerender } = renderHook(
      ({ projectId }) => useScriptProjectRun(projectId, onRunAdvancesTab),
      { wrapper, initialProps: { projectId: PROJECT_ID } }
    );
    act(() => {
      result.current.startRun({
        planId: "run-of-first-project",
        advanceToTabId: "assets",
        ownerTabId: "script"
      });
    });
    reportPlanStatus("run-of-first-project", "RUNNING");

    rerender({ projectId: "project-2" });
    expect(result.current.isRunActive).toBe(false);

    reportPlanStatus("run-of-first-project", "COMPLETED");
    rerender({ projectId: "project-2" });
    expect(onRunAdvancesTab).not.toHaveBeenCalled();

    rerender({ projectId: PROJECT_ID });
    expect(onRunAdvancesTab).toHaveBeenCalledWith("assets");
  });
});
