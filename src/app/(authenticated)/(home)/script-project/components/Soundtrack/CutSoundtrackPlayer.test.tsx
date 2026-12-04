import { createRef } from "react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { CutSoundtrackPlayer } from "./CutSoundtrackPlayer";

const renderCutSoundtrackPlayer = (
  overrides: Partial<React.ComponentProps<typeof CutSoundtrackPlayer>> = {}
) => {
  const soundtrackPlayerRef = createRef<HTMLAudioElement>();
  const screen = renderWithProviders(
    <CutSoundtrackPlayer
      soundtrackUrl="https://assets.example.com/soundtrack-2.mp3"
      isSoundtrackMuted={false}
      playbackGainDb={-20}
      soundtrackPlayerRef={soundtrackPlayerRef}
      {...overrides}
    />
  );
  return { screen, soundtrackPlayerRef };
};

describe("cut soundtrack player", () => {
  it("hands the timeline its audio element at the chosen music volume", () => {
    const { soundtrackPlayerRef } = renderCutSoundtrackPlayer();

    expect(soundtrackPlayerRef.current?.volume).toBeCloseTo(0.1);
  });

  it("follows a new volume without remounting", () => {
    const { screen, soundtrackPlayerRef } = renderCutSoundtrackPlayer();

    screen.rerender(
      <CutSoundtrackPlayer
        soundtrackUrl="https://assets.example.com/soundtrack-2.mp3"
        isSoundtrackMuted={false}
        playbackGainDb={0}
        soundtrackPlayerRef={soundtrackPlayerRef}
      />
    );

    expect(soundtrackPlayerRef.current?.volume).toBe(1);
  });

  it("goes silent when the soundtrack is muted", () => {
    const { soundtrackPlayerRef } = renderCutSoundtrackPlayer({
      isSoundtrackMuted: true
    });

    expect(soundtrackPlayerRef.current?.muted).toBe(true);
  });
});
