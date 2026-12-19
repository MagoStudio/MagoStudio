import { i18n } from "@config/i18n";
import { AgentActivityInHistory } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SocialMediaCreatorChatActivityHistory } from "./SocialMediaCreatorChatActivityHistory";

const STEP_STARTED_AT = 1_000_000;

const buildFinishedStep = (
  activity: AgentActivityInHistory["activity"],
  stepDurationMs: number
): AgentActivityInHistory => ({
  activity,
  afterDisplayedMessageCount: 2,
  activityStartedAt: STEP_STARTED_AT,
  activityFinishedAt: STEP_STARTED_AT + stepDurationMs
});

describe("SocialMediaCreatorChatActivityHistory", () => {
  it("keeps each finished step's own line, whatever timed line it had reached", () => {
    render(
      <SocialMediaCreatorChatActivityHistory
        finishedActivities={[
          buildFinishedStep("writingScript", 2000),
          buildFinishedStep("castingScript", 40_000),
          buildFinishedStep("generatingVideo", 300_000)
        ]}
      />
    );

    expect(
      screen.getByText(
        i18n.t("social_media_creator.agentActivity.writingScript")
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        i18n.t("social_media_creator.agentActivity.castingScript")
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        i18n.t("social_media_creator.agentActivity.generatingVideo")
      )
    ).toBeTruthy();
    expect(
      screen.queryByText(
        i18n.t(
          "social_media_creator.timedStatusLines.writingScript.adjustingGenre"
        )
      )
    ).toBeNull();
  });
});
