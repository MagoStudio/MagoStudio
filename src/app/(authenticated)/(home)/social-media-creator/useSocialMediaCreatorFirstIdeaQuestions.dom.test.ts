import "@config/i18n";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useSocialMediaCreatorFirstIdeaQuestions } from "./useSocialMediaCreatorFirstIdeaQuestions";

const renderFirstIdeaQuestions = ({
  isTeamMember = false
}: { isTeamMember?: boolean } = {}) => {
  const onIdeaReadyToSend = vi.fn();
  const { result } = renderHook(() =>
    useSocialMediaCreatorFirstIdeaQuestions({ isTeamMember, onIdeaReadyToSend })
  );
  return { result, onIdeaReadyToSend };
};

describe("useSocialMediaCreatorFirstIdeaQuestions", () => {
  it("sends the idea at once with 30 seconds, leaving the genre to the Agent", () => {
    const { result, onIdeaReadyToSend } = renderFirstIdeaQuestions();
    expect(result.current.chosenShortLengthKey).toBe("thirtySeconds");

    act(() =>
      result.current.sendOrHoldFirstIdea({
        messageText: "A taxi stops for Mika",
        images: []
      })
    );

    expect(onIdeaReadyToSend).toHaveBeenCalledWith({
      messageText: "A taxi stops for Mika\n\nLength: 30 seconds",
      images: [],
      ideaSource: "own_idea",
      trendTitle: null,
      lengthSeconds: 30
    });
    expect(result.current.isAwaitingGenre).toBe(false);
  });

  it("offers 60 seconds only to team members", () => {
    const optionKeysFor = (isTeamMember: boolean) =>
      renderFirstIdeaQuestions({
        isTeamMember
      }).result.current.shortLengthOptions.map(({ key }) => key);

    expect(optionKeysFor(false)).toEqual(["fifteenSeconds", "thirtySeconds"]);
    expect(optionKeysFor(true)).toEqual([
      "fifteenSeconds",
      "thirtySeconds",
      "sixtySeconds"
    ]);
  });

  it("sends the length chosen in the dropdown", () => {
    const { result, onIdeaReadyToSend } = renderFirstIdeaQuestions({
      isTeamMember: true
    });
    act(() => result.current.chooseShortLength("sixtySeconds"));

    act(() =>
      result.current.sendOrHoldFirstIdea({
        messageText: "A taxi stops for Mika",
        images: []
      })
    );

    expect(onIdeaReadyToSend).toHaveBeenCalledWith({
      messageText: "A taxi stops for Mika\n\nLength: 60 seconds",
      images: [],
      ideaSource: "own_idea",
      trendTitle: null,
      lengthSeconds: 60
    });
  });

  it("sends a trend at once with its title as the genre", () => {
    const { result, onIdeaReadyToSend } = renderFirstIdeaQuestions();

    act(() =>
      result.current.sendTrendAsFirstIdea({
        trendTitle: "Historical figures as influencers",
        trendPrompt:
          "Make a video in the trend Historical figures as influencers."
      })
    );

    expect(onIdeaReadyToSend).toHaveBeenCalledWith({
      messageText:
        "Make a video in the trend Historical figures as influencers.\n\nGenre: Historical figures as influencers\n\nLength: 30 seconds",
      images: [],
      ideaSource: "trend_card",
      trendTitle: "Historical figures as influencers",
      lengthSeconds: 30
    });
  });
});
