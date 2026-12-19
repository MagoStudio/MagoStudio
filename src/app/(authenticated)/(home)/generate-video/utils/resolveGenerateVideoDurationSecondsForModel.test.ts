import { describe, expect, it } from "vitest";

import { resolveGenerateVideoDurationSecondsForModel } from "./resolveGenerateVideoDurationSecondsForModel";

describe("resolveGenerateVideoDurationSecondsForModel", () => {
  it("keeps a 40 s duration on HappyWan and clamps it to 30 s on Seedance 2.5", () => {
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "happy_wan",
        durationSeconds: 40
      })
    ).toBe(40);
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "runmux_seedance_2_5",
        durationSeconds: 40
      })
    ).toBe(30);
  });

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

  it("raises a 4 s duration to 5 s on Seedance 2.5", () => {
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "runmux_seedance_2_5",
        durationSeconds: 4
      })
    ).toBe(5);
  });

  it("keeps a 4 s duration on a first/last-frame model", () => {
    expect(
      resolveGenerateVideoDurationSecondsForModel({
        model: "runmux_seedance_2_5_fl2v",
        durationSeconds: 4
      })
    ).toBe(4);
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
