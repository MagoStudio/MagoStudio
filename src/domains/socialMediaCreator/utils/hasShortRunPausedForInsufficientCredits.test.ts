import { ShortPipeline } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { hasShortRunPausedForInsufficientCredits } from "./hasShortRunPausedForInsufficientCredits";

const buildPipeline = (
  pipeline: Pick<ShortPipeline, "status" | "error">
): ShortPipeline => ({ plan_id: "plan", stage: "images", ...pipeline });

describe("hasShortRunPausedForInsufficientCredits", () => {
  it("is true when the run paused for want of credits", () => {
    expect(
      hasShortRunPausedForInsufficientCredits(
        buildPipeline({ status: "paused", error: "Insufficient balance" })
      )
    ).toBe(true);
  });

  it("is true when the backend wraps the message in an API error", () => {
    expect(
      hasShortRunPausedForInsufficientCredits(
        buildPipeline({
          status: "paused",
          error:
            "API error 400 POST /projects/project-id/sheets/generate: {'message': 'Insufficient balance'}"
        })
      )
    ).toBe(true);
  });

  it("is false when the run paused for another reason", () => {
    expect(
      hasShortRunPausedForInsufficientCredits(
        buildPipeline({ status: "paused", error: "Paused by an admin" })
      )
    ).toBe(false);
  });

  it("is false when the run failed rather than paused", () => {
    expect(
      hasShortRunPausedForInsufficientCredits(
        buildPipeline({ status: "failed", error: "Insufficient balance" })
      )
    ).toBe(false);
  });
});
