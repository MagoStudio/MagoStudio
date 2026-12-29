import { BulkRendersRun, BulkRendersRunStatus } from "@schemas/bulkRendersRun";
import { describe, expect, it } from "vitest";

import { hasUnfinishedBulkRendersRun } from "./hasUnfinishedBulkRendersRun";

const buildRun = (
  status: BulkRendersRunStatus,
  parentPlanId: string | null = null
) => ({ id: status, status, parent_plan_id: parentPlanId }) as BulkRendersRun;

describe("hasUnfinishedBulkRendersRun", () => {
  it.each(["PENDING", "RUNNING", "PAUSED"] as const)(
    "is true for a %s run",
    (status) => {
      expect(
        hasUnfinishedBulkRendersRun([buildRun("COMPLETED"), buildRun(status)])
      ).toBe(true);
    }
  );

  it("is false when every run has ended, or there is none", () => {
    expect(
      hasUnfinishedBulkRendersRun([
        buildRun("COMPLETED"),
        buildRun("FAILED"),
        buildRun("CANCELLED")
      ])
    ).toBe(false);
    expect(hasUnfinishedBulkRendersRun([])).toBe(false);
  });

  it("ignores a run that belongs to a Plan", () => {
    expect(hasUnfinishedBulkRendersRun([buildRun("RUNNING", "plan-1")])).toBe(
      false
    );
  });
});
