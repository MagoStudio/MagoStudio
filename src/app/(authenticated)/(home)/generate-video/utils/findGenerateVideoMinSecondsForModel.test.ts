import { describe, expect, it } from "vitest";

import { findGenerateVideoMinSecondsForModel } from "./findGenerateVideoMinSecondsForModel";

describe("findGenerateVideoMinSecondsForModel", () => {
  it.each([
    ["runmux_seedance_2_5_fl2v", 4],
    ["runmux_seedance_2_5_flash_fl2v", 4],
    ["runmux_seedance_2_5", 5],
    ["runmux_seedance_2_5_flash", 5],
    ["minimax_h3_max", 5],
    ["happy_wan", 2]
  ] as const)("allows from %s s on %s", (model, minSeconds) => {
    expect(findGenerateVideoMinSecondsForModel(model)).toBe(minSeconds);
  });
});
