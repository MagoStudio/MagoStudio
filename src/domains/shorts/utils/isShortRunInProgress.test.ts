import { describe, expect, it } from "vitest";

import { isShortRunInProgress } from "./isShortRunInProgress";

describe("isShortRunInProgress", () => {
  it("is true while the pipeline runs", () => {
    expect(isShortRunInProgress({ status: "running" })).toBe(true);
  });

  it.each([
    "paused",
    "idle",
    "done",
    "failed",
    "awaiting_go_ahead",
    "awaiting_approval"
  ] as const)("is false when the pipeline is %s", (status) => {
    expect(isShortRunInProgress({ status })).toBe(false);
  });

  it("is false before the short is loaded", () => {
    expect(isShortRunInProgress(undefined)).toBe(false);
  });
});
