import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { GenerateVideoSettingsHeader } from "./GenerateVideoSettingsHeader";

vi.mock(
  "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser",
  () => ({
    useIsRunmuxSafeModeOptOutAvailableForUser: () => false
  })
);

it("rejects pasted desktop-only settings in a web project", async () => {
  const user = userEvent.setup();
  await navigator.clipboard.writeText(
    JSON.stringify({
      projectType: "text_to_video",
      mago_engine: "minimax_h3_local",
      resolution: "720p",
      prompt: "Snow",
      durationInSeconds: 7,
      aspect_ratio: "9:16"
    })
  );
  renderWithProviders(<GenerateVideoSettingsHeader />);
  await user.click(screen.getByRole("button", { name: /paste/i }));
  expect(
    await screen.findByText(/This video model is unavailable in this project/)
  ).toBeInTheDocument();
});
