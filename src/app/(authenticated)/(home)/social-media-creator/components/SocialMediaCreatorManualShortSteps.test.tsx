import { i18n } from "@config/i18n";
import { ShownAgentActivity } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SocialMediaCreatorManualShortSteps } from "./SocialMediaCreatorManualShortSteps";

const buildActivity = (activity: ShownAgentActivity) => ({
  activity,
  afterDisplayedMessageCount: 2,
  activityStartedAt: 0,
  activityFinishedAt: null
});

describe("SocialMediaCreatorManualShortSteps", () => {
  it("shows each result, the user's go-ahead, then what the go-ahead started", () => {
    const { container } = render(
      <SocialMediaCreatorManualShortSteps
        finishedActivities={[
          buildActivity("writingStory"),
          buildActivity("writingScript"),
          buildActivity("creatingAssets"),
          buildActivity("generatingVideo")
        ]}
        gateAnswers={[
          { gate: "story", credits: 0, afterDisplayedMessageCount: 2 },
          { gate: "script", credits: 0, afterDisplayedMessageCount: 2 },
          { gate: "assets", credits: 120, afterDisplayedMessageCount: 2 }
        ]}
        storyCards={<div>STORY</div>}
        scriptCard={<div>SCRIPT</div>}
        castCards={<div>CAST</div>}
      />
    );
    const makeTheVideo = i18n.t("social_media_creator.manual.goAhead.assets");
    expect(container.textContent).toBe(
      [
        i18n.t("social_media_creator.agentActivity.writingStory"),
        "STORY",
        i18n.t("social_media_creator.manual.goAhead.story"),
        i18n.t("social_media_creator.agentActivity.writingScript"),
        "SCRIPT",
        i18n.t("social_media_creator.manual.goAhead.script"),
        i18n.t("social_media_creator.agentActivity.creatingAssets"),
        "CAST",
        i18n.t("social_media_creator.manual.goAheadWithCredits", {
          goAhead: makeTheVideo,
          count: 120,
          credits: 120
        }),
        i18n.t("social_media_creator.agentActivity.generatingVideo")
      ].join("")
    );
  });
});
