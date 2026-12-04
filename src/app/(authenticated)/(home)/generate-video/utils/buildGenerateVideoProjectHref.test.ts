import { describe, expect, it } from "vitest";

import { buildGenerateVideoProjectHref } from "./buildGenerateVideoProjectHref";

describe("buildGenerateVideoProjectHref", () => {
  it("opens the project on its Shot", () => {
    expect(
      buildGenerateVideoProjectHref({ projectId: "p 1", shotId: "s1" })
    ).toBe("/generate-video/?projectId=p+1&timelineId=s1");
  });

  it("also selects the new take", () => {
    expect(
      buildGenerateVideoProjectHref({
        projectId: "p1",
        shotId: "s1",
        selectedTakeId: "t1"
      })
    ).toBe("/generate-video/?projectId=p1&timelineId=s1&selectedTrackIds=t1");
  });
});
