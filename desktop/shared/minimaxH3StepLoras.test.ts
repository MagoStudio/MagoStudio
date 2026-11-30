import { describe, expect, it } from "vitest";

import { resolveMiniMaxH3Speedup } from "./minimaxH3Speedups";
import { resolveMiniMaxH3QualitySteps } from "./minimaxH3StepLoras";

describe("saved MiniMax speedups", () => {
  it.each([
    [undefined, "pika_flex_8_step"],
    [16, "pika_flex_8_step"],
    ["four", "pika_flex_8_step"],
    [2, "pika_flex_2_step"],
    [3, "minimax_turbo_4_step"],
    [4, "minimax_turbo_4_step"],
    [8, "pdd_acc_8_step"]
  ])("reads the numeric setting %s as %s", (value, id) =>
    expect(resolveMiniMaxH3Speedup(undefined, value)).toBe(id)
  );
  it("prefers an explicit selection when a project also has old settings", () => {
    expect(resolveMiniMaxH3Speedup("pika_flex_8_step", 8)).toBe(
      "pika_flex_8_step"
    );
  });
});

describe("resolveMiniMaxH3QualitySteps", () => {
  it.each([
    ["draft", 2],
    ["turbo", 4],
    ["medium", 4],
    ["hd", 8],
    ["high", 8],
    [undefined, 8]
  ])("resolves %s quality to %i steps", (quality, expectedSteps) => {
    expect(resolveMiniMaxH3QualitySteps(quality)).toBe(expectedSteps);
  });
});
