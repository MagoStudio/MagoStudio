import { describe, expect, it } from "vitest";

import { findGenerateVideoMaxReferenceImageCountForModel } from "./findGenerateVideoMaxReferenceImageCountForModel";

describe("findGenerateVideoMaxReferenceImageCountForModel", () => {
  it("allows 50 reference images on HappyWan", () => {
    expect(findGenerateVideoMaxReferenceImageCountForModel("happy_wan")).toBe(
      50
    );
  });

  it.each([
    "runmux_seedance_2_5",
    "runmux_seedance_2_5_flash",
    "minimax_h3_max"
  ] as const)("keeps 9 reference images on %s", (model) => {
    expect(findGenerateVideoMaxReferenceImageCountForModel(model)).toBe(9);
  });
});
