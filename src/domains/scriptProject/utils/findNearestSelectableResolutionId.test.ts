import { describe, expect, it } from "vitest";

import { findNearestSelectableResolutionId } from "./findNearestSelectableResolutionId";

describe("findNearestSelectableResolutionId", () => {
  it.each([
    ["480p", "480p"],
    ["720p", "720p"],
    ["768p", "720p"],
    ["1080p", "1080p"]
  ] as const)("shows %s as %s when 1080p is offered", (resolutionId, shown) => {
    expect(
      findNearestSelectableResolutionId({
        resolutionId,
        selectableResolutionIds: ["480p", "720p", "1080p"]
      })
    ).toBe(shown);
  });

  it("shows a 1080p project as 720p when 1080p is not offered", () => {
    expect(
      findNearestSelectableResolutionId({
        resolutionId: "1080p",
        selectableResolutionIds: ["480p", "720p"]
      })
    ).toBe("720p");
  });
});
