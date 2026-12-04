import { describe, expect, it } from "vitest";

import { resolveShotRenderStates } from "./resolveShotRenderStates";

describe("resolveShotRenderStates", () => {
  it("merges the run this tab started with the backend's in-progress list", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(),
        inProgressShotTimelineIds: new Set(["b", "c"]),
        failedShotTimelineIds: new Set()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["a", "b", "c"]),
      failedShotTimelineIds: new Set()
    });
  });

  it("drops a Shot the plan failed even though this tab's run still lists it", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(["plan-1"]),
        inProgressShotTimelineIds: new Set(["b"]),
        failedShotTimelineIds: new Set(["a"])
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["b"]),
      failedShotTimelineIds: new Set(["a"])
    });
  });

  it("drops a Shot that finished while the rest of the run still renders, once the backend tracks the run", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(["plan-1"]),
        inProgressShotTimelineIds: new Set(["b"]),
        failedShotTimelineIds: new Set()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["b"]),
      failedShotTimelineIds: new Set()
    });
  });

  it("keeps this tab's run list while the backend only tracks another plan", () => {
    expect(
      resolveShotRenderStates({
        activeRuns: [{ planId: "plan-1", shotTimelineIds: ["a", "b"] }],
        planIdsTrackedByBackend: new Set(["plan-0"]),
        inProgressShotTimelineIds: new Set(["c"]),
        failedShotTimelineIds: new Set()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["a", "b", "c"]),
      failedShotTimelineIds: new Set()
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
        failedShotTimelineIds: new Set()
      })
    ).toEqual({
      renderingShotTimelineIds: new Set(["b", "d"]),
      failedShotTimelineIds: new Set()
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
          failedShotTimelineIds: new Set(["shot", "other"])
        })
      ).toEqual({
        renderingShotTimelineIds: new Set(["shot"]),
        failedShotTimelineIds: new Set(["other"])
      });
    }
  );
});
