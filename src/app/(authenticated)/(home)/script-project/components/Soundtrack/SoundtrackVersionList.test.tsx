import { SoundtrackVersion } from "@schemas/scriptProject";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { SoundtrackVersionList } from "./SoundtrackVersionList";

const buildSoundtrackVersion = (
  overrides: Partial<SoundtrackVersion> & Pick<SoundtrackVersion, "number">
): SoundtrackVersion => ({
  asset_id: `soundtrack-version-${overrides.number}`,
  prompt: `Prompt ${overrides.number}`,
  duration_s: 54,
  cut_duration_s: 54,
  status: "ready",
  error: null,
  plan_id: `plan-${overrides.number}`,
  created_at: "2026-11-03T14:05:00.000Z",
  url: `https://assets.example.com/soundtrack-${overrides.number}.mp3`,
  ...overrides
});

const soundtrackVersionsOldestFirst = [
  buildSoundtrackVersion({ number: 1, cut_duration_s: 48 }),
  buildSoundtrackVersion({ number: 2 })
];

const renderSoundtrackVersionList = (
  overrides: Partial<React.ComponentProps<typeof SoundtrackVersionList>> = {}
) => {
  const handlers = {
    onPinSoundtrackVersion: vi.fn(),
    onDownloadSoundtrackVersion: vi.fn(),
    onDeleteSoundtrackVersion: vi.fn()
  };
  const screen = renderWithProviders(
    <SoundtrackVersionList
      soundtrackVersionsOldestFirst={soundtrackVersionsOldestFirst}
      pinnedSoundtrackVersionId="soundtrack-version-2"
      currentCutDurationSeconds={54}
      playbackGainDb={null}
      {...handlers}
      {...overrides}
    />
  );
  return { screen, ...handlers };
};

describe("soundtrack version list", () => {
  it("lists every version, newest first", () => {
    const { screen } = renderSoundtrackVersionList();

    const listedSoundtrackVersionIds = screen
      .getAllByTestId(/^soundtrack-version-soundtrack-version-\d$/)
      .map((row) => row.dataset.testid);

    expect(listedSoundtrackVersionIds).toEqual([
      "soundtrack-version-soundtrack-version-2",
      "soundtrack-version-soundtrack-version-1"
    ]);
  });

  it("pins another ready version", async () => {
    const user = userEvent.setup();
    const { screen, onPinSoundtrackVersion } = renderSoundtrackVersionList();

    await user.click(
      screen.getByTestId("soundtrack-version-pin-soundtrack-version-1")
    );

    expect(onPinSoundtrackVersion).toHaveBeenCalledWith("soundtrack-version-1");
  });

  it("turns the music off by unpinning the pinned version", async () => {
    const user = userEvent.setup();
    const { screen, onPinSoundtrackVersion } = renderSoundtrackVersionList();

    await user.click(
      screen.getByTestId("soundtrack-version-unpin-soundtrack-version-2")
    );

    expect(onPinSoundtrackVersion).toHaveBeenCalledWith(null);
  });

  it("marks only the versions made for another video length out of date", () => {
    const { screen } = renderSoundtrackVersionList();

    expect(
      screen.getByTestId("soundtrack-version-out-of-date-soundtrack-version-1")
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(
        "soundtrack-version-out-of-date-soundtrack-version-2"
      )
    ).not.toBeInTheDocument();
  });

  it("plays, downloads and deletes a ready version", async () => {
    const user = userEvent.setup();
    const { screen, onDownloadSoundtrackVersion, onDeleteSoundtrackVersion } =
      renderSoundtrackVersionList();

    expect(
      screen.getByTestId("soundtrack-version-player-soundtrack-version-1")
    ).toHaveAttribute("src", soundtrackVersionsOldestFirst[0].url);

    await user.click(
      screen.getByTestId("soundtrack-version-download-soundtrack-version-1")
    );
    await user.click(
      screen.getByTestId("soundtrack-version-delete-soundtrack-version-1")
    );

    expect(onDownloadSoundtrackVersion).toHaveBeenCalledWith(
      soundtrackVersionsOldestFirst[0]
    );
    expect(onDeleteSoundtrackVersion).toHaveBeenCalledWith(
      soundtrackVersionsOldestFirst[0]
    );
  });

  it("plays every version at the chosen music volume", () => {
    const { screen } = renderSoundtrackVersionList({ playbackGainDb: -20 });

    const soundtrackPlayer = screen.getByTestId(
      "soundtrack-version-player-soundtrack-version-1"
    ) as HTMLAudioElement;

    expect(soundtrackPlayer.volume).toBeCloseTo(0.1);
  });

  it("shows a composing version without Pin, player, download or delete", () => {
    const { screen } = renderSoundtrackVersionList({
      soundtrackVersionsOldestFirst: [
        buildSoundtrackVersion({ number: 3, status: "pending", url: null })
      ],
      pinnedSoundtrackVersionId: null
    });

    expect(
      screen.getByTestId("soundtrack-version-composing-soundtrack-version-3")
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("soundtrack-version-pin-soundtrack-version-3")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("soundtrack-version-player-soundtrack-version-3")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("soundtrack-version-delete-soundtrack-version-3")
    ).not.toBeInTheDocument();
  });

  it("shows why a failed version failed", () => {
    const { screen } = renderSoundtrackVersionList({
      soundtrackVersionsOldestFirst: [
        buildSoundtrackVersion({
          number: 4,
          status: "failed",
          url: null,
          error: "The provider refused this prompt."
        })
      ],
      pinnedSoundtrackVersionId: null
    });

    expect(
      screen.getByTestId("soundtrack-version-failed-soundtrack-version-4")
    ).toBeInTheDocument();
    expect(
      screen.getByText("The provider refused this prompt.")
    ).toBeInTheDocument();
  });

  it("offers no Delete while deleting versions is unavailable", () => {
    const { screen } = renderSoundtrackVersionList({
      onDeleteSoundtrackVersion: undefined
    });

    expect(
      screen.queryByTestId("soundtrack-version-delete-soundtrack-version-1")
    ).not.toBeInTheDocument();
  });
});
