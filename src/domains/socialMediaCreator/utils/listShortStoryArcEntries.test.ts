import { Short } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { listShortStoryArcEntries } from "./listShortStoryArcEntries";

const storyArc = {
  hook: "A stranger boards",
  inciting_incident: "The safe is empty",
  rising_action: "The guard suspects her",
  climax: "She jumps off the bridge"
};

const buildShort = (storyArcFields: Partial<Short>) =>
  ({ arc: null, ...storyArcFields }) as Short;

describe("listShortStoryArcEntries", () => {
  it("lists nothing before the short loads", () => {
    expect(listShortStoryArcEntries(undefined)).toEqual([]);
  });

  it("lists every story arc the backend returns", () => {
    const storyArcEntries = [
      { arc: storyArc, message_id: null, created_at: null },
      { arc: storyArc, message_id: "message-4", created_at: null }
    ];

    expect(
      listShortStoryArcEntries(
        buildShort({ arc: storyArc, arcs: storyArcEntries })
      )
    ).toBe(storyArcEntries);
  });

  it("lists the latest story arc alone, after the first idea, from a backend with no arcs list", () => {
    expect(listShortStoryArcEntries(buildShort({ arc: storyArc }))).toEqual([
      { arc: storyArc, message_id: null, created_at: null }
    ]);
  });

  it("lists nothing when the short has no story arc yet", () => {
    expect(listShortStoryArcEntries(buildShort({}))).toEqual([]);
  });
});
