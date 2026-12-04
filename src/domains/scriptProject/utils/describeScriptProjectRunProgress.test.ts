import { PlanStatus } from "@schemas/plan";
import { describe, expect, it } from "vitest";

import { describeScriptProjectRunProgress } from "./describeScriptProjectRunProgress";

const planWithStatus = (status: PlanStatus) => ({
  isError: false,
  progress: { status }
});

const planPausedForCredits = {
  isError: false,
  progress: {
    status: "PAUSED" as const,
    error: { message: "Insufficient balance" }
  }
};

describe("describeScriptProjectRunProgress", () => {
  it("is unsettled while the main plan runs", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: planWithStatus("RUNNING"),
        followUpPlans: []
      })
    ).toMatchObject({ hasRunSettled: false, hasRunFinished: false });
  });

  it("is unsettled before the main plan has reported at all", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: undefined,
        followUpPlans: []
      })
    ).toMatchObject({ hasRunSettled: false, hasRunFinished: false });
  });

  it("finishes once the main plan and every follow-up plan have finished", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: planWithStatus("COMPLETED"),
        followUpPlans: [planWithStatus("COMPLETED")]
      })
    ).toMatchObject({
      hasRunSettled: true,
      hasRunFinished: true,
      hasRunFailed: false
    });
  });

  it("stays unsettled while a follow-up plan still runs", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: planWithStatus("COMPLETED"),
        followUpPlans: [planWithStatus("RUNNING")]
      })
    ).toMatchObject({ hasRunSettled: false, hasRunFinished: false });
  });

  it("counts a follow-up plan whose progress cannot be read as settled", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: planWithStatus("COMPLETED"),
        followUpPlans: [{ isError: true, progress: undefined }]
      })
    ).toMatchObject({ hasRunSettled: true, hasRunFinished: true });
  });

  it("fails when a follow-up plan fails", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: planWithStatus("COMPLETED"),
        followUpPlans: [planWithStatus("FAILED")]
      })
    ).toMatchObject({ hasRunFinished: true, hasRunFailed: true });
  });

  it("settles without finishing when the main plan's progress cannot be read", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: { isError: true, progress: undefined },
        followUpPlans: []
      })
    ).toMatchObject({
      hasRunSettled: true,
      hasRunFinished: false,
      hasRunProgressErrored: true
    });
  });

  it("settles without finishing while paused for missing credits", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: planPausedForCredits,
        followUpPlans: []
      })
    ).toMatchObject({
      hasRunSettled: true,
      hasRunFinished: false,
      isRunPausedForInsufficientCredits: true
    });
  });

  it("reports the main plan's current step", () => {
    expect(
      describeScriptProjectRunProgress({
        mainPlan: {
          isError: false,
          progress: {
            status: "RUNNING",
            current_step: { tool_name: "submit_script_casting" }
          }
        },
        followUpPlans: []
      }).runCurrentStepToolName
    ).toBe("submit_script_casting");
  });
});
