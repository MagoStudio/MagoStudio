import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { OnOffSwitcherInput } from "./OnOffSwitcherInput";

const renderSoundSwitcher = (value: boolean) => {
  const setValue = vi.fn();
  const onValueChange = vi.fn();
  renderWithProviders(
    <OnOffSwitcherInput
      key="generateAudio"
      name="generateAudio"
      label="Sound"
      ariaLabel="Sound"
      labelCaption=""
      tooltip=""
      value={value}
      defaultValue={true}
      setValue={setValue}
      onValueChange={onValueChange}
    />
  );
  return { setValue, onValueChange };
};

describe("OnOffSwitcherInput", () => {
  it("shows the label beside an On / Off switcher", () => {
    renderSoundSwitcher(true);

    expect(screen.getByText("Sound")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(["On", "Off"]);
  });

  it("turns the setting off and on", async () => {
    const user = userEvent.setup();
    const { setValue, onValueChange } = renderSoundSwitcher(true);

    await user.click(screen.getByRole("button", { name: "Off" }));
    await user.click(screen.getByRole("button", { name: "On" }));

    expect(setValue.mock.calls).toEqual([[false], [true]]);
    expect(onValueChange).toHaveBeenLastCalledWith("generateAudio", true);
  });
});
