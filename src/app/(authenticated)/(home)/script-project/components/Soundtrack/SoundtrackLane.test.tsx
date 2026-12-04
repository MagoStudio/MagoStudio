import { SoundtrackVersion } from "@schemas/scriptProject";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { SoundtrackLane } from "./SoundtrackLane";

vi.mock("@components/AnimatedGradient", () => ({
  AnimatedGradient: () => null
}));

const pinnedSoundtrackVersion: SoundtrackVersion = {
  asset_id: "soundtrack-version-2",
  number: 2,
  prompt: "Warm piano",
  duration_s: 10,
  cut_duration_s: 10,
  status: "ready",
  error: null,
  plan_id: "plan-2",
  created_at: "2026-11-03T14:05:00.000Z",
  url: "https://assets.example.com/soundtrack-2.mp3"
};

const renderSoundtrackLane = (
  overrides: Partial<React.ComponentProps<typeof SoundtrackLane>> = {}
) => {
  const handlers = {
    onGenerateSoundtrack: vi.fn(),
    onRegenerateSoundtrack: vi.fn(),
    onDownloadSoundtrackVersion: vi.fn(),
    onDeleteSoundtrackVersion: vi.fn(),
    onToggleSoundtrackMuted: vi.fn(),
    onSoundtrackGainChange: vi.fn()
  };
  const screen = renderWithProviders(
    <SoundtrackLane
      soundtrackLaneState="empty"
      pinnedSoundtrackVersion={null}
      readySoundtrackVersionCount={0}
      cutTotalDurationFrames={240}
      isSoundtrackMuted={false}
      chosenSoundtrackGainDb={-14}
      minSoundtrackGainDb={-30}
      maxSoundtrackGainDb={0}
      {...handlers}
      {...overrides}
    />
  );
  return { screen, ...handlers };
};

describe("soundtrack lane", () => {
  it("shows a Generate soundtrack button in the empty lane", async () => {
    const user = userEvent.setup();
    const { screen, onGenerateSoundtrack } = renderSoundtrackLane();

    await user.click(screen.getByTestId("script-project-generate-soundtrack"));

    expect(onGenerateSoundtrack).toHaveBeenCalledOnce();
  });

  it("disables Generate soundtrack when no Shot is visible", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "disabled"
    });

    expect(
      screen.getByTestId("script-project-generate-soundtrack")
    ).toBeDisabled();
  });

  it("says there is no soundtrack when the music was turned off", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "musicOff",
      readySoundtrackVersionCount: 2
    });

    expect(
      screen.getByTestId("cut-timeline-soundtrack-lane-musicOff")
    ).toHaveTextContent("No soundtrack");
    expect(
      screen.getByTestId("script-project-generate-soundtrack")
    ).toBeEnabled();
  });

  it("regenerates, downloads and deletes the pinned version", async () => {
    const user = userEvent.setup();
    const {
      screen,
      onRegenerateSoundtrack,
      onDownloadSoundtrackVersion,
      onDeleteSoundtrackVersion
    } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1
    });

    await user.click(screen.getByTestId("cut-timeline-soundtrack-regenerate"));
    await user.click(screen.getByTestId("cut-timeline-soundtrack-download"));
    await user.click(screen.getByTestId("cut-timeline-soundtrack-delete"));

    expect(onRegenerateSoundtrack).toHaveBeenCalledOnce();
    expect(onDownloadSoundtrackVersion).toHaveBeenCalledWith(
      pinnedSoundtrackVersion
    );
    expect(onDeleteSoundtrackVersion).toHaveBeenCalledWith(
      pinnedSoundtrackVersion
    );
  });

  it("moves the music volume in 2 dB steps from the level line on the clip", async () => {
    const user = userEvent.setup();
    const { screen, onSoundtrackGainChange } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1
    });
    const musicVolumeLine = screen.getByRole("slider", {
      name: "Music volume"
    });

    expect(musicVolumeLine).toHaveValue("-14");

    musicVolumeLine.focus();
    await user.keyboard("{ArrowUp}");

    expect(onSoundtrackGainChange).toHaveBeenCalledWith(-12);
  });

  it("shows no level line before the volume is known", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1,
      chosenSoundtrackGainDb: null
    });

    expect(
      screen.queryByTestId("cut-timeline-soundtrack-gain-line")
    ).not.toBeInTheDocument();
  });

  it("mutes the soundtrack from the sound icon on the clip", async () => {
    const user = userEvent.setup();
    const { screen, onToggleSoundtrackMuted } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1
    });

    await user.click(screen.getByRole("button", { name: "Mute sound" }));

    expect(onToggleSoundtrackMuted).toHaveBeenCalledOnce();
  });

  it("offers Unmute once the soundtrack is muted", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1,
      isSoundtrackMuted: true
    });

    expect(
      screen.getByTestId("cut-timeline-soundtrack-mute-toggle")
    ).toHaveAccessibleName("Unmute sound");
  });

  it("offers no Delete while deleting versions is unavailable", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1,
      onDeleteSoundtrackVersion: undefined
    });

    expect(
      screen.queryByTestId("cut-timeline-soundtrack-delete")
    ).not.toBeInTheDocument();
  });

  it("hides the version name while only one version is ready", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1
    });

    expect(
      screen.queryByTestId("cut-timeline-soundtrack-version-name")
    ).not.toBeInTheDocument();
  });

  it("names the pinned version once there are two versions", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "ready",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 2
    });

    expect(
      screen.getByTestId("cut-timeline-soundtrack-version-name")
    ).toHaveTextContent("Version 2");
  });

  it("cuts a longer soundtrack off at the end of the video", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "outOfDate",
      pinnedSoundtrackVersion: { ...pinnedSoundtrackVersion, duration_s: 15 },
      readySoundtrackVersionCount: 1,
      cutTotalDurationFrames: 240
    });

    expect(screen.getByTestId("cut-timeline-soundtrack-clip")).toHaveStyle({
      width: "100%"
    });
  });

  it("marks the end of the video a shorter soundtrack leaves without music", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "outOfDate",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1,
      cutTotalDurationFrames: 480
    });

    expect(screen.getByTestId("cut-timeline-soundtrack-clip")).toHaveStyle({
      width: "50%"
    });
    expect(
      screen.getByTestId("cut-timeline-soundtrack-missing-at-video-end")
    ).toHaveTextContent("No music for the last 0:10");
  });

  it("leaves the out-of-date note off the clip, since the clip length already shows it", () => {
    const { screen } = renderSoundtrackLane({
      soundtrackLaneState: "outOfDate",
      pinnedSoundtrackVersion,
      readySoundtrackVersionCount: 1,
      cutTotalDurationFrames: 480
    });

    expect(
      screen.queryByText("Out of date: the video length changed")
    ).not.toBeInTheDocument();
  });

  it("keeps the mute toggle while the soundtrack regenerates so a muted soundtrack can be unmuted", async () => {
    const user = userEvent.setup();
    const { screen, onToggleSoundtrackMuted } = renderSoundtrackLane({
      soundtrackLaneState: "generating",
      pinnedSoundtrackVersion,
      isSoundtrackMuted: true
    });

    await user.click(screen.getByTestId("cut-timeline-soundtrack-mute-toggle"));

    expect(onToggleSoundtrackMuted).toHaveBeenCalledOnce();
  });

  it("hides the mute toggle when there is nothing to mute", () => {
    const { screen } = renderSoundtrackLane({ soundtrackLaneState: "empty" });

    expect(
      screen.queryByTestId("cut-timeline-soundtrack-mute-toggle")
    ).not.toBeInTheDocument();
  });
});
