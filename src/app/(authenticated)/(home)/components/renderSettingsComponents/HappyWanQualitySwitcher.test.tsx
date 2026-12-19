import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { HappyWanQualitySwitcher } from "./HappyWanQualitySwitcher";

const renderQualitySwitcher = (value: boolean, isDisabled = false) => {
  const setValue = vi.fn();
  const onValueChange = vi.fn();
  renderWithProviders(
    <HappyWanQualitySwitcher
      key="prime"
      name="prime"
      label="Quality"
      ariaLabel="Quality"
      labelCaption=""
      tooltip=""
      value={value}
      isDisabled={isDisabled}
      defaultValue={false}
      setValue={setValue}
      onValueChange={onValueChange}
    />
  );
  return { setValue, onValueChange };
};

describe("HappyWanQualitySwitcher", () => {
  it("shows the label beside a High / Ultra switcher", () => {
    renderQualitySwitcher(false);

    expect(screen.getByText("Quality")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(["High", "Ultra"]);
  });

  it("selects Prime with Ultra and standard with High", async () => {
    const user = userEvent.setup();
    const { setValue, onValueChange } = renderQualitySwitcher(false);

    await user.click(screen.getByRole("button", { name: "Ultra" }));
    await user.click(screen.getByRole("button", { name: "High" }));

    expect(setValue.mock.calls).toEqual([[true], [false]]);
    expect(onValueChange).toHaveBeenLastCalledWith("prime", false);
  });

  it("names the High / Ultra group with its label for screen readers", () => {
    renderQualitySwitcher(false);

    expect(screen.getByRole("group", { name: "Quality" })).toBeInTheDocument();
  });

  it("ignores clicks while disabled", async () => {
    const user = userEvent.setup();
    const { setValue } = renderQualitySwitcher(false, true);

    await user.click(screen.getByRole("button", { name: "Ultra" }));

    expect(screen.getByRole("button", { name: "Ultra" })).toBeDisabled();
    expect(setValue).not.toHaveBeenCalled();
  });
});
