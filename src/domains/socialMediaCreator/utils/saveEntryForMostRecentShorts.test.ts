import { describe, expect, it } from "vitest";

import {
  MOST_RECENT_SHORTS_KEPT_IN_BROWSER,
  saveEntryForMostRecentShorts
} from "./saveEntryForMostRecentShorts";

const buildEntriesForShorts = (shortCount: number) =>
  Object.fromEntries(
    Array.from({ length: shortCount }, (_, shortIndex) => [
      `short-${shortIndex}`,
      shortIndex
    ])
  );

describe("saveEntryForMostRecentShorts", () => {
  it("adds the entry of a new short last", () => {
    const savedEntries = saveEntryForMostRecentShorts({
      entriesByShortId: buildEntriesForShorts(2),
      shortId: "short-new",
      entry: 99
    });
    expect(Object.keys(savedEntries)).toEqual([
      "short-0",
      "short-1",
      "short-new"
    ]);
  });

  it("moves an updated short to the end, as the most recent", () => {
    const savedEntries = saveEntryForMostRecentShorts({
      entriesByShortId: buildEntriesForShorts(3),
      shortId: "short-0",
      entry: 99
    });
    expect(Object.entries(savedEntries)).toEqual([
      ["short-1", 1],
      ["short-2", 2],
      ["short-0", 99]
    ]);
  });

  it("drops the oldest shorts past the limit", () => {
    const savedEntries = saveEntryForMostRecentShorts({
      entriesByShortId: buildEntriesForShorts(
        MOST_RECENT_SHORTS_KEPT_IN_BROWSER
      ),
      shortId: "short-new",
      entry: 99
    });
    const savedShortIds = Object.keys(savedEntries);
    expect(savedShortIds).toHaveLength(MOST_RECENT_SHORTS_KEPT_IN_BROWSER);
    expect(savedShortIds).not.toContain("short-0");
    expect(savedShortIds.at(-1)).toBe("short-new");
  });
});
