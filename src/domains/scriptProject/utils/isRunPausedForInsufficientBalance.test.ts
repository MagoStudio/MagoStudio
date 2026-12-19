import { describe, expect, it } from "vitest";

import { isRunPausedForInsufficientBalance } from "./isRunPausedForInsufficientBalance";

describe("isRunPausedForInsufficientBalance", () => {
  it("is true for a run the worker paused on a short balance", () => {
    expect(
      isRunPausedForInsufficientBalance({
        status: "PAUSED",
        error: { message: "Insufficient balance" }
      })
    ).toBe(true);
  });

  it("is true when the backend gives the short balance as a reason", () => {
    expect(
      isRunPausedForInsufficientBalance({
        status: "PAUSED",
        error: { reason: "insufficient_balance" }
      })
    ).toBe(true);
  });

  it("is false for a run paused for another reason", () => {
    expect(
      isRunPausedForInsufficientBalance({
        status: "PAUSED",
        error: { reason: "awaiting_img2img_review" }
      })
    ).toBe(false);
    expect(
      isRunPausedForInsufficientBalance({ status: "PAUSED", error: null })
    ).toBe(false);
    expect(
      isRunPausedForInsufficientBalance({
        status: "PAUSED",
        error: "Insufficient balance"
      })
    ).toBe(false);
  });

  it("is false once the run is no longer paused, even if the old error stays", () => {
    expect(
      isRunPausedForInsufficientBalance({
        status: "RUNNING",
        error: { message: "Insufficient balance" }
      })
    ).toBe(false);
  });
});
