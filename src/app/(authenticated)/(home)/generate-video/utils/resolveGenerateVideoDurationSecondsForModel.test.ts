import { describe, expect, it } from "vitest";

import { resolveGenerateVideoDurationSecondsForModel } from "./resolveGenerateVideoDurationSecondsForModel";

describe("resolveGenerateVideoDurationSecondsForModel", () => {
  it("keeps a 30 s duration on Seedance 2.5", () => {
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "runmux_seedance_2_5",
        durationSeconds: 30
      })
    ).toBe(30);
  });

  it("clamps a 30 s duration to 15 s on MiniMax H3 Max", () => {
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "minimax_h3_max",
        durationSeconds: 30
      })
    ).toBe(15);
  });

  it("keeps a duration already inside the MiniMax H3 Max range", () => {
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "minimax_h3_max",
        durationSeconds: 8
      })
    ).toBe(8);
  });
});
