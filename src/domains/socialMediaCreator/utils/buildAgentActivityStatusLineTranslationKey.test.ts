import { describe, expect, it } from "vitest";

import { buildAgentActivityStatusLineTranslationKey } from "./buildAgentActivityStatusLineTranslationKey";

describe("buildAgentActivityStatusLineTranslationKey", () => {
  it("names the timed line the step had reached", () => {
    expect(
      buildAgentActivityStatusLineTranslationKey({
        activity: "writingScript",
        activityElapsedMs: 25_000
      })
    ).toBe("social_media_creator.timedStatusLines.writingScript.writingScript");
  });

  it("names the step itself when it has no timed lines", () => {
    expect(
      buildAgentActivityStatusLineTranslationKey({
        activity: "creatingAssets",
        activityElapsedMs: 25_000
      })
    ).toBe("social_media_creator.agentActivity.creatingAssets");
  });
});
