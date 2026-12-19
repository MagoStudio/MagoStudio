import { describe, expect, it } from "vitest";

import { formatElapsedTime } from "./formatElapsedTime";

describe("formatElapsedTime", () => {
  it("shows minutes and two-digit seconds", () => {
    expect(formatElapsedTime(42_000)).toBe("0:42");
    expect(formatElapsedTime(185_400)).toBe("3:05");
  });

  it("never shows a negative time", () => {
    expect(formatElapsedTime(-500)).toBe("0:00");
  });
});
