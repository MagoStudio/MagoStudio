import { ProjectSoundtrack } from "@schemas/scriptProject";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { SoundtrackDialog } from "./SoundtrackDialog";

const soundtrackWithoutVersions: ProjectSoundtrack = {
  pinned_asset_id: null,
  gain_db: -14,
  gain_db_min: -30,
  gain_db_max: 0,
  default_duration_s: 112,
  min_duration_s: 3,
  max_duration_s: 600,
  max_prompt_chars: 2000,
  credits: 1,
  versions: []
};

const soundtrackWithOneVersion: ProjectSoundtrack = {
  ...soundtrackWithoutVersions,
  pinned_asset_id: "soundtrack-version-1",
  versions: [
    {
      asset_id: "soundtrack-version-1",
      number: 1,
      prompt: "Warm piano",
      duration_s: 112,
      cut_duration_s: 112,
      status: "ready",
      error: null,
      plan_id: "plan-1",
      created_at: "2026-11-03T14:05:00.000Z",
      url: "https://assets.example.com/soundtrack-1.mp3"
    }
  ]
};

type DialogOverrides = Partial<React.ComponentProps<typeof SoundtrackDialog>>;

const SoundtrackDialogWithState: React.FC<DialogOverrides> = (overrides) => {
  const [draftSoundtrackPrompt, setDraftSoundtrackPrompt] = useState(
    overrides.draftSoundtrackPrompt ?? ""
  );
  const [isSoundtrackDialogOpen, setIsSoundtrackDialogOpen] = useState(true);
  return (
    <SoundtrackDialog
      projectId="project-1"
      soundtrack={soundtrackWithoutVersions}
      isSoundtrackComposeSubmitting={false}
      pinnedSoundtrackVersionId={null}
      chosenSoundtrackGainDb={null}
      onGenerateSoundtrack={vi.fn()}
      onPinSoundtrackVersion={vi.fn()}
      onDownloadSoundtrackVersion={vi.fn()}
      {...overrides}
      isOpen={isSoundtrackDialogOpen}
      draftSoundtrackPrompt={draftSoundtrackPrompt}
      onDraftSoundtrackPromptChange={setDraftSoundtrackPrompt}
      onClose={() => setIsSoundtrackDialogOpen(false)}
    />
  );
};

describe("soundtrack dialog", () => {
  it("shows no versions before the first generation", () => {
    const screen = renderWithProviders(<SoundtrackDialogWithState />);

    expect(
      screen.queryByTestId("script-project-soundtrack-versions")
    ).not.toBeInTheDocument();
  });

  it("lists the versions under the prompt, with no volume row, once one is pinned", () => {
    const screen = renderWithProviders(
      <SoundtrackDialogWithState
        soundtrack={soundtrackWithOneVersion}
        pinnedSoundtrackVersionId="soundtrack-version-1"
        chosenSoundtrackGainDb={-14}
      />
    );

    expect(
      screen.getByTestId("script-project-soundtrack-versions")
    ).toHaveTextContent("Version 1");
    expect(screen.queryByText("Music volume")).not.toBeInTheDocument();
  });

  it("shows the credit price and no duration field", () => {
    const screen = renderWithProviders(<SoundtrackDialogWithState />);

    expect(
      screen.getByTestId("script-project-generate-soundtrack-submit")
    ).toHaveTextContent("1");
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("generates once a prompt is typed, then closes", async () => {
    const user = userEvent.setup();
    const onGenerateSoundtrack = vi.fn();
    const screen = renderWithProviders(
      <SoundtrackDialogWithState onGenerateSoundtrack={onGenerateSoundtrack} />
    );

    expect(
      screen.getByTestId("script-project-generate-soundtrack-submit")
    ).toBeDisabled();

    await user.type(
      screen.getByTestId("script-project-soundtrack-prompt"),
      "Warm piano"
    );
    await user.click(
      screen.getByTestId("script-project-generate-soundtrack-submit")
    );

    expect(onGenerateSoundtrack).toHaveBeenCalledOnce();
    expect(
      screen.queryByTestId("script-project-soundtrack-prompt-dialog")
    ).not.toBeInTheDocument();
  });

  it("keeps Optimize prompt enabled when the prompt is exactly at the backend limit", () => {
    const promptAtLimit = "a".repeat(
      soundtrackWithoutVersions.max_prompt_chars
    );
    const screen = renderWithProviders(
      <SoundtrackDialogWithState draftSoundtrackPrompt={promptAtLimit} />
    );

    expect(screen.getByTestId("soundtrack-enhance-prompt")).toBeEnabled();
  });

  it("disables Optimize prompt when the prompt is over the backend limit", () => {
    const promptOverLimit = "a".repeat(
      soundtrackWithoutVersions.max_prompt_chars + 1
    );
    const screen = renderWithProviders(
      <SoundtrackDialogWithState draftSoundtrackPrompt={promptOverLimit} />
    );

    expect(screen.getByTestId("soundtrack-enhance-prompt")).toBeDisabled();
  });

  it("cannot generate while the cut has no length", () => {
    const screen = renderWithProviders(
      <SoundtrackDialogWithState
        draftSoundtrackPrompt="Warm piano"
        soundtrack={{ ...soundtrackWithoutVersions, default_duration_s: 0 }}
      />
    );

    expect(
      screen.getByTestId("script-project-generate-soundtrack-submit")
    ).toBeDisabled();
  });

  it("folds the prompt tips until their name is clicked, and folds them back on a second click", async () => {
    const user = userEvent.setup();
    const screen = renderWithProviders(<SoundtrackDialogWithState />);
    const promptTipsToggle = screen.getByTestId(
      "soundtrack-prompt-tips-toggle"
    );

    expect(promptTipsToggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("soundtrack-prompt-tips")).not.toBeVisible();

    await user.click(promptTipsToggle);

    expect(promptTipsToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("soundtrack-prompt-tips")).toBeVisible();

    await user.click(promptTipsToggle);

    expect(promptTipsToggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("soundtrack-prompt-tips")).not.toBeVisible();
  });

  it("closes from the close icon without generating", async () => {
    const user = userEvent.setup();
    const onGenerateSoundtrack = vi.fn();
    const screen = renderWithProviders(
      <SoundtrackDialogWithState
        draftSoundtrackPrompt="Warm piano"
        onGenerateSoundtrack={onGenerateSoundtrack}
      />
    );

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onGenerateSoundtrack).not.toHaveBeenCalled();
    expect(
      screen.queryByTestId("script-project-soundtrack-prompt-dialog")
    ).not.toBeInTheDocument();
  });

  it("warns that the last part of the video gets no music when the cut is longer than the maximum", () => {
    const screen = renderWithProviders(
      <SoundtrackDialogWithState
        soundtrack={{ ...soundtrackWithoutVersions, default_duration_s: 700 }}
      />
    );

    expect(
      screen.getByTestId("soundtrack-duration-exceeds-maximum")
    ).toBeInTheDocument();
  });

  it("shows no duration warning when the cut fits the maximum", () => {
    const screen = renderWithProviders(<SoundtrackDialogWithState />);

    expect(
      screen.queryByTestId("soundtrack-duration-exceeds-maximum")
    ).not.toBeInTheDocument();
  });
});
