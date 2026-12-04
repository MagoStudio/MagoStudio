import { Layer } from "@schemas/layer";
import { describe, expect, it } from "vitest";

import { findNewestTrack } from "./findNewestTrack";

const trackCreatedAt = (id: string, created_at: string) =>
  ({ id, created_at }) as unknown as Layer;

describe("findNewestTrack", () => {
  it("picks the most recently created track", () => {
    expect(
      findNewestTrack([
        trackCreatedAt("older", "2026-11-18T09:00:00Z"),
        trackCreatedAt("newest", "2026-11-18T11:00:00Z"),
        trackCreatedAt("middle", "2026-11-18T10:00:00Z")
      ])?.id
    ).toBe("newest");
  });

  it("gives nothing for no tracks", () => {
    expect(findNewestTrack([])).toBeUndefined();
  });
});
