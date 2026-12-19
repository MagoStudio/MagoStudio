import { currentVideoFrameAtom, isPlayingAtom } from "@store/atoms";
import { act, renderHook } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { useSeekShotTimelineToFrame } from "./useSeekShotTimelineToFrame";

const renderUseSeekShotTimelineToFrame = ({
  isPlaying,
  currentFrame
}: {
  isPlaying: boolean;
  currentFrame: number;
}) => {
  const store = createStore();
  store.set(isPlayingAtom, isPlaying);
  store.set(currentVideoFrameAtom, currentFrame);
  const { result } = renderHook(() => useSeekShotTimelineToFrame(), {
    wrapper: ({ children }) => createElement(Provider, { store }, children)
  });
  return {
    result,
    readIsPlaying: () => store.get(isPlayingAtom),
    readCurrentFrame: () => store.get(currentVideoFrameAtom)
  };
};

describe("useSeekShotTimelineToFrame", () => {
  it("stops playback and moves the playhead when seeking while playing", () => {
    const { result, readIsPlaying, readCurrentFrame } =
      renderUseSeekShotTimelineToFrame({ isPlaying: true, currentFrame: 10 });

    act(() => {
      result.current.seekShotTimelineToFrame(40);
    });

    expect(readIsPlaying()).toBe(false);
    expect(readCurrentFrame()).toBe(40);
  });

  it("moves the playhead and stays paused when seeking while paused", () => {
    const { result, readIsPlaying, readCurrentFrame } =
      renderUseSeekShotTimelineToFrame({ isPlaying: false, currentFrame: 10 });

    act(() => {
      result.current.seekShotTimelineToFrame(3);
    });

    expect(readIsPlaying()).toBe(false);
    expect(readCurrentFrame()).toBe(3);
  });

  it("stops playback without moving the playhead", () => {
    const { result, readIsPlaying, readCurrentFrame } =
      renderUseSeekShotTimelineToFrame({ isPlaying: true, currentFrame: 25 });

    act(() => {
      result.current.stopShotTimelinePlayback();
    });

    expect(readIsPlaying()).toBe(false);
    expect(readCurrentFrame()).toBe(25);
  });
});
