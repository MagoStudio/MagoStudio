import { describe, expect, it } from "vitest";

import { findGenerateVideoMaxSecondsForModel } from "./findGenerateVideoMaxSecondsForModel";

describe("findGenerateVideoMaxSecondsForModel", () => {
  it.each([
    ["runmux_seedance_2_5", 30],
    ["runmux_seedance_2_5_flash", 30],
    ["minimax_h3_max", 15],
    ["happy_wan", 45]
  ] as const)("allows up to %s s on %s", (model, maxSeconds) => {
    expect(findGenerateVideoMaxSecondsForModel(model)).toBe(maxSeconds);
  });
});
