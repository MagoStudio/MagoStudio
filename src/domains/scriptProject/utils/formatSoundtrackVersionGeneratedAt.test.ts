import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { formatSoundtrackVersionGeneratedAt } from "./formatSoundtrackVersionGeneratedAt";

describe("formatSoundtrackVersionGeneratedAt", () => {
  it("shows the local time, then the date", () => {
    const generatedAtIsoTimestamp = dayjs("2026-11-03T14:05:00").toISOString();

    expect(formatSoundtrackVersionGeneratedAt(generatedAtIsoTimestamp)).toBe(
      "14:05 03.11.2026"
    );
  });
});
