import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { usePlayingVoicePreviewKey } from "./usePlayingVoicePreviewKey";

const buildPendingPlayback = () => {
  let finishPlaybackStart: (didStartPlaying: boolean) => void = () => {};
  const playbackStart = new Promise<boolean>((resolve) => {
    finishPlaybackStart = resolve;
  });
  return { playbackStart, finishPlaybackStart };
};

describe("usePlayingVoicePreviewKey", () => {
  it("marks a voice as playing as soon as playback is asked for", async () => {
    const playingVoicePreview = renderHook(() => usePlayingVoicePreviewKey());

    await act(() =>
      playingVoicePreview.result.current.trackVoicePreviewPlayback(
        "aomori",
        () => Promise.resolve(true)
      )
    );

    expect(playingVoicePreview.result.current.playingVoicePreviewKey).toBe(
      "aomori"
    );
  });

  it("clears the voice when its playback fails to start", async () => {
    const playingVoicePreview = renderHook(() => usePlayingVoicePreviewKey());

    await act(() =>
      playingVoicePreview.result.current.trackVoicePreviewPlayback(
        "aomori",
        () => Promise.resolve(false)
      )
    );

    expect(
      playingVoicePreview.result.current.playingVoicePreviewKey
    ).toBeNull();
  });

  it("keeps the newer voice when an older playback gives up", async () => {
    const playingVoicePreview = renderHook(() => usePlayingVoicePreviewKey());
    const olderPlayback = buildPendingPlayback();

    let olderPlaybackTracking: Promise<void> = Promise.resolve();
    act(() => {
      olderPlaybackTracking =
        playingVoicePreview.result.current.trackVoicePreviewPlayback(
          "aomori",
          () => olderPlayback.playbackStart
        );
    });
    await act(() =>
      playingVoicePreview.result.current.trackVoicePreviewPlayback(
        "reyes",
        () => Promise.resolve(true)
      )
    );
    await act(async () => {
      olderPlayback.finishPlaybackStart(false);
      await olderPlaybackTracking;
    });

    expect(playingVoicePreview.result.current.playingVoicePreviewKey).toBe(
      "reyes"
    );
  });

  it("clears the voice when the user stops it", async () => {
    const playingVoicePreview = renderHook(() => usePlayingVoicePreviewKey());

    await act(() =>
      playingVoicePreview.result.current.trackVoicePreviewPlayback(
        "aomori",
        () => Promise.resolve(true)
      )
    );
    act(() => playingVoicePreview.result.current.clearPlayingVoicePreviewKey());

    expect(
      playingVoicePreview.result.current.playingVoicePreviewKey
    ).toBeNull();
  });
});
