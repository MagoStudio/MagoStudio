import { describe, expect, it } from "vitest";

import { formatMegabytes } from "./formatMegabytes";

describe("formatMegabytes", () => {
  it("shows one digit after the point", () => {
    expect(formatMegabytes(12_440_000)).toBe("12.4");
    expect(formatMegabytes(8_000_000)).toBe("8.0");
  });

  it("never shows a real file as 0.0", () => {
    expect(formatMegabytes(20_000)).toBe("0.1");
  });
});
