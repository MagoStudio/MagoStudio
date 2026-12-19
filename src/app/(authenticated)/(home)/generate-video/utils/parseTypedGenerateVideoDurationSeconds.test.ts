import { describe, expect, it } from "vitest";

import { parseTypedGenerateVideoDurationSeconds } from "./parseTypedGenerateVideoDurationSeconds";

describe("parseTypedGenerateVideoDurationSeconds", () => {
  it.each([
    [5, "runmux_seedance_2_5"],
    [12, "runmux_seedance_2_5"],
    [30, "runmux_seedance_2_5"],
    [15, "minimax_h3_max"]
  ] as const)("accepts %s s on %s", (typedSeconds, model) => {
    expect(
      parseTypedGenerateVideoDurationSeconds({ typedSeconds, model })
    ).toBe(typedSeconds);
  });

  it.each([
    [1, "runmux_seedance_2_5"],
    [4, "runmux_seedance_2_5"],
    [31, "runmux_seedance_2_5"],
    [99, "runmux_seedance_2_5"],
    [16, "minimax_h3_max"],
    [Number.NaN, "runmux_seedance_2_5"]
  ] as const)("rejects %s s on %s", (typedSeconds, model) => {
    expect(
      parseTypedGenerateVideoDurationSeconds({ typedSeconds, model })
    ).toBeUndefined();
  });

  it("rounds a typed fraction to whole seconds", () => {
    expect(
      parseTypedGenerateVideoDurationSeconds({
        typedSeconds: 7.5,
        model: "runmux_seedance_2_5"
      })
    ).toBe(8);
  });

  it("rejects a fraction that rounds outside the range", () => {
    expect(
      parseTypedGenerateVideoDurationSeconds({
        typedSeconds: 4.4,
        model: "runmux_seedance_2_5"
      })
    ).toBeUndefined();
  });
});
