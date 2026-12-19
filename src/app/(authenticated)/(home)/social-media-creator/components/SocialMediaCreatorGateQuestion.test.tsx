import { i18n } from "@config/i18n";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SocialMediaCreatorGateQuestion } from "./SocialMediaCreatorGateQuestion";

const renderQuestion = ({ estimatedCredits }: { estimatedCredits: number }) => {
  const onGoAhead = vi.fn();
  const onPickExample = vi.fn();
  render(
    <SocialMediaCreatorGateQuestion
      gate="assets"
      estimatedCredits={estimatedCredits}
      examples={["Shorten scene 2", "Change what Pepper says"]}
      isDisabled={false}
      isGoingAhead={false}
      onGoAhead={onGoAhead}
      onPickExample={onPickExample}
    />
  );
  return { onGoAhead, onPickExample };
};

describe("SocialMediaCreatorGateQuestion", () => {
  it("goes ahead with one button that names the next step and its price", () => {
    const { onGoAhead, onPickExample } = renderQuestion({
      estimatedCredits: 620
    });
    const goAheadButton = screen.getByTestId("short-chat-gate-go-ahead");
    expect(goAheadButton.textContent).toContain(
      i18n.t("social_media_creator.manual.goAhead.assets")
    );
    expect(goAheadButton.textContent).toContain("620");
    fireEvent.click(goAheadButton);
    expect(onGoAhead).toHaveBeenCalledOnce();
    expect(onPickExample).not.toHaveBeenCalled();
  });

  it("shows no price when the next step is free", () => {
    renderQuestion({ estimatedCredits: 0 });
    expect(screen.getByTestId("short-chat-gate-go-ahead").textContent).toBe(
      i18n.t("social_media_creator.manual.goAhead.assets")
    );
  });

  it("hands over the pressed example without going ahead", () => {
    const { onGoAhead, onPickExample } = renderQuestion({
      estimatedCredits: 0
    });
    fireEvent.click(screen.getByText("Change what Pepper says"));
    expect(onPickExample).toHaveBeenCalledWith("Change what Pepper says");
    expect(onGoAhead).not.toHaveBeenCalled();
  });
});
