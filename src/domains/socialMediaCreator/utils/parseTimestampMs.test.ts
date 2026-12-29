import { describe, expect, it } from "vitest";

import { parseTimestampMs } from "./parseTimestampMs";

describe("parseTimestampMs", () => {
  it("reads a timestamp", () => {
    expect(parseTimestampMs("1970-01-01T00:00:01Z")).toBe(1000);
  });

  it("returns null when there is no readable timestamp", () => {
    expect(parseTimestampMs(null)).toBeNull();
    expect(parseTimestampMs(undefined)).toBeNull();
    expect(parseTimestampMs("yesterday")).toBeNull();
  });
});
