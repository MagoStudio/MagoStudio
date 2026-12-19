import { BulkRendersRun } from "@schemas/bulkRendersRun";
import { describe, expect, it } from "vitest";

import { resolveShotRenderStates } from "./resolveShotRenderStates";

const pausedOnCredits = {
  pausedRun: { id: "paused-plan" } as BulkRendersRun,
  isRunPausedForInsufficientBalance: true,
  pausedShotCountInRun: 3
};

describe("resolveShotRenderStates", () => {
  it("merges the run this tab started with the backend's in-progress list", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(),
        inProgressShotTimelineIds: new Set(["b", "c"]),
        failedShotTimelineIds: new Set(),
        pausedShotRuns: new Map()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["a", "b", "c"]),
      failedShotTimelineIds: new Set(),
      pausedShotRuns: new Map()
    });
  });

  it("drops a Shot the plan failed even though this tab's run still lists it", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(["plan-1"]),
        inProgressShotTimelineIds: new Set(["b"]),
        failedShotTimelineIds: new Set(["a"]),
        pausedShotRuns: new Map()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["b"]),
      failedShotTimelineIds: new Set(["a"]),
      pausedShotRuns: new Map()
    });
  });

  it("drops a Shot that finished while the rest of the run still renders, once the backend tracks the run", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(["plan-1"]),
        inProgressShotTimelineIds: new Set(["b"]),
        failedShotTimelineIds: new Set(),
        pausedShotRuns: new Map()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["b"]),
      failedShotTimelineIds: new Set(),
      pausedShotRuns: new Map()
    });
  });

  it("keeps this tab's run list while the backend only tracks another plan", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(["plan-0"]),
        inProgressShotTimelineIds: new Set(["c"]),
        failedShotTimelineIds: new Set(),
        pausedShotRuns: new Map()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["a", "b", "c"]),
      failedShotTimelineIds: new Set(),
      pausedShotRuns: new Map()
    });
  });

  it("keeps the Shots of a newer run the backend does not track yet, alongside an older tracked run", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [
          { planId: "older", shotTimelineIds: ["a"] },
          { planId: "newer", shotTimelineIds: ["d"] }
        ],
        planIdsTrackedByBackend: new Set(["older"]),
        inProgressShotTimelineIds: new Set(["b"]),
        failedShotTimelineIds: new Set(),
        pausedShotRuns: new Map()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["b", "d"]),
      failedShotTimelineIds: new Set(),
      pausedShotRuns: new Map()
    });
  });

  it.each([false, true])(
    "keeps a retry rendering after another plan failed the same Shot (retry reported: %s)",
    (retryReported) => {
      expect(
        resolveShotRenderStates({
          activeRuns: [
            { planId: "older", shotTimelineIds: ["shot"] },
            { planId: "retry", shotTimelineIds: ["shot"] }
          ],
          planIdsTrackedByBackend: new Set(
            retryReported ? ["older", "retry"] : ["older"]
          ),
          inProgressShotTimelineIds: new Set(retryReported ? ["shot"] : []),
          failedShotTimelineIds: new Set(["shot", "other"]),
          pausedShotRuns: new Map()
        })
      ).toEqual({
        renderingShotTimelineIds: new Set(["shot"]),
        failedShotTimelineIds: new Set(["other"]),
        pausedShotRuns: new Map()
      });
    }
  );

  it("reports a paused Shot as paused, not rendering", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "paused-plan", shotTimelineIds: ["a"] }],
        planIdsTrackedByBackend: new Set(["paused-plan"]),
        inProgressShotTimelineIds: new Set(),
        failedShotTimelineIds: new Set(),
        pausedShotRuns: new Map([["a", pausedOnCredits]])
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(),
      failedShotTimelineIds: new Set(),
      pausedShotRuns: new Map([
        ["a", { ...pausedOnCredits, pausedShotCountInRun: 1 }]
      ])
    });
  });

  it("counts only the paused Shots it shows, once per run", () => {
    const { pausedShotRuns } = resolveShotRenderStates({
      activeRuns: [],
      planIdsTrackedByBackend: new Set(),
      inProgressShotTimelineIds: new Set(["covered-by-newer-run"]),
      failedShotTimelineIds: new Set(),
      pausedShotRuns: new Map([
        ["a", pausedOnCredits],
        ["b", pausedOnCredits],
        ["covered-by-newer-run", pausedOnCredits]
      ])
    });

    expect(pausedShotRuns.get("a")?.pausedShotCountInRun).toBe(2);
    expect(pausedShotRuns.get("b")).toBe(pausedShotRuns.get("a"));
  });

  it("leaves a paused Shot rendering when another running run covers it, and failed when it failed", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [],
        planIdsTrackedByBackend: new Set(),
        inProgressShotTimelineIds: new Set(["rendering"]),
        failedShotTimelineIds: new Set(["failed"]),
        pausedShotRuns: new Map([
          ["rendering", pausedOnCredits],
          ["failed", pausedOnCredits],
          ["paused", pausedOnCredits]
        ])
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["rendering"]),
      failedShotTimelineIds: new Set(["failed"]),
      pausedShotRuns: new Map([
        ["paused", { ...pausedOnCredits, pausedShotCountInRun: 1 }]
      ])
    });
  });
});
