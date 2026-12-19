import { i18n } from "@config/i18n";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SocialMediaCreatorShortModeSwitcher } from "./SocialMediaCreatorShortModeSwitcher";

describe("SocialMediaCreatorShortModeSwitcher", () => {
  it("shows both modes, explains the chosen one, and chooses the pressed one", () => {
    const onChooseShortMode = vi.fn();
    render(
      <SocialMediaCreatorShortModeSwitcher
        shortMode="manual"
        onChooseShortMode={onChooseShortMode}
      />
    );
    expect(
      screen.getByText(
        i18n.t("social_media_creator.manual.mode.manual.description")
      )
    ).toBeTruthy();
    fireEvent.click(
      screen.getByText(i18n.t("social_media_creator.manual.mode.auto.label"))
    );
    expect(onChooseShortMode).toHaveBeenCalledWith("auto");
  });
});
