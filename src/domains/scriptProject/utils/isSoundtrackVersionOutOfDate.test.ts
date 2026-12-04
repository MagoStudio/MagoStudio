import { describe, expect, it } from "vitest";

import { isSoundtrackVersionOutOfDate } from "./isSoundtrackVersionOutOfDate";

describe("isSoundtrackVersionOutOfDate", () => {
  it("is up to date while the cut keeps the length it had when the version was requested", () => {
    expect(
      isSoundtrackVersionOutOfDate({
        soundtrackVersion: { cut_duration_s: 54 },
        currentCutDurationSeconds: 54
      })
    ).toBe(false);
  });

  it("is out of date once the cut length changes", () => {
    expect(
      isSoundtrackVersionOutOfDate({
        soundtrackVersion: { cut_duration_s: 54 },
        currentCutDurationSeconds: 61.5
      })
    ).toBe(true);
  });

  it("is never out of date when the backend did not record the cut length", () => {
    expect(
      isSoundtrackVersionOutOfDate({
        soundtrackVersion: { cut_duration_s: null },
        currentCutDurationSeconds: 61.5
      })
    ).toBe(false);
  });
});
