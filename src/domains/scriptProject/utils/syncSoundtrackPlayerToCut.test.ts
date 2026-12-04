import { describe, expect, it, vi } from "vitest";

import {
  SyncedSoundtrackPlayer,
  syncSoundtrackPlayerToCut
} from "./syncSoundtrackPlayerToCut";

const buildSoundtrackPlayer = (
  overrides: Partial<SyncedSoundtrackPlayer> = {}
): SyncedSoundtrackPlayer => ({
  currentTime: 0,
  duration: 60,
  paused: true,
  pause: vi.fn(),
  play: vi.fn(async () => undefined),
  ...overrides
});

describe("syncSoundtrackPlayerToCut", () => {
  it("starts the music at the playhead when the cut plays", () => {
    const soundtrackPlayer = buildSoundtrackPlayer();

    syncSoundtrackPlayerToCut({
      soundtrackPlayer,
      cutPlaybackSeconds: 12,
      isCutPlaying: true
    });

    expect(soundtrackPlayer.currentTime).toBe(12);
    expect(soundtrackPlayer.play).toHaveBeenCalledOnce();
  });

  it("leaves the music alone while it keeps pace with the playhead", () => {
    const soundtrackPlayer = buildSoundtrackPlayer({
      currentTime: 12.1,
      paused: false
    });

    syncSoundtrackPlayerToCut({
      soundtrackPlayer,
      cutPlaybackSeconds: 12,
      isCutPlaying: true
    });

    expect(soundtrackPlayer.currentTime).toBe(12.1);
    expect(soundtrackPlayer.play).not.toHaveBeenCalled();
  });

  it("jumps the music back to the playhead once it drifts", () => {
    const soundtrackPlayer = buildSoundtrackPlayer({
      currentTime: 14,
      paused: false
    });

    syncSoundtrackPlayerToCut({
      soundtrackPlayer,
      cutPlaybackSeconds: 12,
      isCutPlaying: true
    });

    expect(soundtrackPlayer.currentTime).toBe(12);
  });

  it("pauses the music at the playhead when the cut stops or seeks while paused", () => {
    const soundtrackPlayer = buildSoundtrackPlayer({ paused: false });

    syncSoundtrackPlayerToCut({
      soundtrackPlayer,
      cutPlaybackSeconds: 30,
      isCutPlaying: false
    });

    expect(soundtrackPlayer.pause).toHaveBeenCalledOnce();
    expect(soundtrackPlayer.currentTime).toBe(30);
  });

  it("stays silent once the playhead is past the end of shorter music", () => {
    const soundtrackPlayer = buildSoundtrackPlayer({ duration: 40 });

    syncSoundtrackPlayerToCut({
      soundtrackPlayer,
      cutPlaybackSeconds: 45,
      isCutPlaying: true
    });

    expect(soundtrackPlayer.play).not.toHaveBeenCalled();
  });

  it("does nothing when there is no soundtrack to play", () => {
    expect(() =>
      syncSoundtrackPlayerToCut({
        soundtrackPlayer: null,
        cutPlaybackSeconds: 12,
        isCutPlaying: true
      })
    ).not.toThrow();
  });
});
