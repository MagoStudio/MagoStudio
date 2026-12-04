import { BulkRendersRunStep } from "@schemas/bulkRendersRun";
import { describe, expect, it } from "vitest";

import { hasPlanReportedSheetTokens } from "./hasPlanReportedSheetTokens";

const step = (toolName: string, result: unknown): BulkRendersRunStep =>
  ({
    id: `${toolName}-step`,
    plan_id: "plan-1",
    timeline_id: "sheets-timeline",
    step_order: 0,
    tool_name: toolName,
    status: result === null ? "PENDING" : "COMPLETED",
    result,
    error: null,
    retry_count: null,
    started_at: null,
    finished_at: null
  }) as unknown as BulkRendersRunStep;

describe("hasPlanReportedSheetTokens", () => {
  it("is false before the steps load", () => {
    expect(hasPlanReportedSheetTokens(undefined)).toBe(false);
  });

  it("is false while the batch submit step has no result yet", () => {
    expect(
      hasPlanReportedSheetTokens([
        step("submit_img2img_batch", null),
        step("poll_img2img_batch", null)
      ])
    ).toBe(false);
  });

  it("is true once the batch submit step has a result", () => {
    expect(
      hasPlanReportedSheetTokens([
        step("submit_img2img_batch", { jobs: [{ key: "hero" }] }),
        step("poll_img2img_batch", null)
      ])
    ).toBe(true);
  });

  it("ignores results of steps other than the batch submit", () => {
    expect(
      hasPlanReportedSheetTokens([
        step("submit_img2img_batch", null),
        step("poll_img2img_batch", { images: {} })
      ])
    ).toBe(false);
  });
});
