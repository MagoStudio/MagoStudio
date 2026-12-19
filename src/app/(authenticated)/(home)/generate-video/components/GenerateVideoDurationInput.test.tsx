import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { GenerateVideoFormValues } from "../utils/generateVideoFormSchema";

import { GenerateVideoDurationInput } from "./GenerateVideoDurationInput";

const INITIAL_DURATION_SECONDS = 8;

const DurationInputWithSavedValue = ({
  model,
  onSavedDurationSecondsChange
}: {
  model: GenerateVideoFormValues["model"];
  onSavedDurationSecondsChange: (durationSeconds: number) => void;
}) => {
  const [savedDurationSeconds, setSavedDurationSeconds] = useState(
    INITIAL_DURATION_SECONDS
  );
  return (
    <GenerateVideoDurationInput
      model={model}
      durationSeconds={savedDurationSeconds}
      onDurationSecondsChange={(durationSeconds) => {
        onSavedDurationSecondsChange(durationSeconds);
        setSavedDurationSeconds(durationSeconds);
      }}
    />
  );
};

const renderDurationInput = (model: GenerateVideoFormValues["model"]) => {
  const onSavedDurationSecondsChange = vi.fn();
  renderWithProviders(
    <DurationInputWithSavedValue
      model={model}
      onSavedDurationSecondsChange={onSavedDurationSecondsChange}
    />
  );
  return {
    onSavedDurationSecondsChange,
    durationField: screen.getByRole("spinbutton", { name: "Duration" }),
    durationSlider: screen.getByRole("slider", { name: "Duration" })
  };
};

describe("GenerateVideoDurationInput", () => {
  it("shows a named slider and a number field with the same value and the unit", () => {
    const { durationField, durationSlider } = renderDurationInput(
      "runmux_seedance_2_5"
    );

    expect(durationSlider).toHaveValue(String(INITIAL_DURATION_SECONDS));
    expect(durationField).toHaveValue(INITIAL_DURATION_SECONDS);
    expect(screen.getByText("s")).toBeInTheDocument();
  });

  it("keeps a two-digit duration while it is typed and saves only the final value", async () => {
    const user = userEvent.setup();
    const { durationField, durationSlider, onSavedDurationSecondsChange } =
      renderDurationInput("runmux_seedance_2_5");

    await user.clear(durationField);
    await user.type(durationField, "1");

    expect(durationField).toHaveValue(1);
    expect(onSavedDurationSecondsChange).not.toHaveBeenCalled();

    await user.type(durationField, "2");

    expect(durationField).toHaveValue(12);
    expect(durationSlider).toHaveValue("12");
    expect(onSavedDurationSecondsChange.mock.calls).toEqual([[12]]);
  });

  it.each([
    ["50", "runmux_seedance_2_5", 30],
    ["16", "minimax_h3_max", 15]
  ] as const)(
    "clamps %s typed on %s to %s s while it is typed, before blur",
    async (typedText, model, clampedDurationSeconds) => {
      const user = userEvent.setup();
      const { durationField, durationSlider, onSavedDurationSecondsChange } =
        renderDurationInput(model);

      await user.clear(durationField);
      await user.type(durationField, typedText);

      expect(durationField).toHaveValue(clampedDurationSeconds);
      expect(durationSlider).toHaveValue(String(clampedDurationSeconds));
      expect(onSavedDurationSecondsChange).toHaveBeenLastCalledWith(
        clampedDurationSeconds
      );
    }
  );

  it.each([
    ["99", "runmux_seedance_2_5", 30],
    ["16", "minimax_h3_max", 15],
    ["2", "runmux_seedance_2_5", 5]
  ] as const)(
    "clamps %s typed on %s to %s s on blur",
    async (typedText, model, clampedDurationSeconds) => {
      const user = userEvent.setup();
      const { durationField, durationSlider, onSavedDurationSecondsChange } =
        renderDurationInput(model);

      await user.clear(durationField);
      await user.type(durationField, typedText);
      await user.tab();

      expect(durationField).toHaveValue(clampedDurationSeconds);
      expect(durationSlider).toHaveValue(String(clampedDurationSeconds));
      expect(onSavedDurationSecondsChange).toHaveBeenLastCalledWith(
        clampedDurationSeconds
      );
    }
  );
});
