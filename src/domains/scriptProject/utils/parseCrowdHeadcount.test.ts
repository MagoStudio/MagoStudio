import { describe, expect, it } from "vitest";

import { parseCrowdHeadcount } from "./parseCrowdHeadcount";

describe("parseCrowdHeadcount", () => {
  it("saves an empty field as no headcount", () => {
    expect(parseCrowdHeadcount("  ")).toEqual({
      isValid: true,
      headcount: null
    });
  });

  it.each([
    ["2", 2],
    [" 40 ", 40],
    ["10000", 10_000]
  ])("accepts %s", (raw, headcount) => {
    expect(parseCrowdHeadcount(raw)).toEqual({ isValid: true, headcount });
  });

  it.each(["1", "0", "-3", "2.5", "five", "10001", "1e3"])(
    "refuses %s",
    (raw) => {
      expect(parseCrowdHeadcount(raw)).toEqual({ isValid: false });
    }
  );
});
