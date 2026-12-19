import { describe, expect, it } from "vitest";

import { roundToTenthOfSecond } from "./roundToTenthOfSecond";

describe("roundToTenthOfSecond", () => {
  it("rounds to one decimal", () => {
    expect(roundToTenthOfSecond(12.44)).toBe(12.4);
    expect(roundToTenthOfSecond(12.46)).toBe(12.5);
    expect(roundToTenthOfSecond(16)).toBe(16);
  });
});
