import { describe, expect, it } from "vitest";

import { resolveRenderingSheetTokens } from "./resolveRenderingSheetTokens";

describe("resolveRenderingSheetTokens", () => {
  it("merges the run this tab started with the backend's in-progress list", () => {
    expect(
      resolveRenderingSheetTokens({
        activeRuns: [{ planId: "plan-1", sheetTokens: ["hero", "villain"] }],
        planIdsReportingSheetTokens: new Set(),
        inProgressSheetTokens: new Set(["villain", "castle"])
      })
    ).toEqual(new Set(["hero", "villain", "castle"]));
  });

  it("drops a sheet that finished while the rest of the run still renders, once the backend reports the run's sheet tokens", () => {
    expect(
      resolveRenderingSheetTokens({
        activeRuns: [{ planId: "plan-1", sheetTokens: ["hero", "villain"] }],
        planIdsReportingSheetTokens: new Set(["plan-1"]),
        inProgressSheetTokens: new Set(["villain"])
      })
    ).toEqual(new Set(["villain"]));
  });

  it("keeps this tab's run list while only another plan reports sheet tokens", () => {
    expect(
      resolveRenderingSheetTokens({
        activeRuns: [{ planId: "plan-1", sheetTokens: ["hero"] }],
        planIdsReportingSheetTokens: new Set(["plan-0"]),
        inProgressSheetTokens: new Set(["castle"])
      })
    ).toEqual(new Set(["hero", "castle"]));
  });

  it("keeps the sheets of a newer run the backend does not report yet, alongside an older reported run", () => {
    expect(
      resolveRenderingSheetTokens({
        activeRuns: [
          { planId: "older", sheetTokens: ["hero"] },
          { planId: "newer", sheetTokens: ["castle"] }
        ],
        planIdsReportingSheetTokens: new Set(["older"]),
        inProgressSheetTokens: new Set(["villain"])
      })
    ).toEqual(new Set(["villain", "castle"]));
  });
});
