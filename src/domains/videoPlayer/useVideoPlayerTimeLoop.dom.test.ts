import { LayerType } from "@schemas/layer";
import {
  currentVideoFrameAtom,
  isPlayingAtom,
  videoElementRefsAtom
} from "@store/atoms";
import { act, renderHook } from "@testing-library/react";
import { getDefaultStore } from "jotai";
import { afterEach, expect, it, vi } from "vitest";

import { useVideoPlayerTimeLoop } from "./useVideoPlayerTimeLoop";

vi.mock("@/platform/localDesktop", () => ({ isLocalApp: true }));
vi.mock("./useFpsForShot", () => ({ useFpsForShot: () => ({ fps: 30 }) }));
vi.mock("@domains/track/useSelectedTracks", () => ({
  useSelectedTracks: () => ({
    data: [
      {
        id: "render",
        type: LayerType.RENDER,
        clips: [
          { data: { timeline_offset: 12 }, asset: { data: { duration: 154 } } }
        ]
      }
    ]
  })
}));

const store = getDefaultStore();

afterEach(() => {
  vi.useRealTimers();
  store.set(isPlayingAtom, false);
  store.set(videoElementRefsAtom, {});
  store.set(currentVideoFrameAtom, 0);
});

it("follows a single desktop video through buffering, the final frame and the native loop", () => {
  vi.useFakeTimers();
  const video = document.createElement("video");
  store.set(videoElementRefsAtom, { render: video });
  store.set(currentVideoFrameAtom, 12);
  store.set(isPlayingAtom, true);
  const { unmount } = renderHook(() => useVideoPlayerTimeLoop());
  const tick = (seconds: number, elapsed: number) => {
    video.currentTime = seconds;
    act(() => {
      vi.advanceTimersByTime(elapsed);
    });
    return store.get(currentVideoFrameAtom);
  };
  expect(tick(0, 200)).toBe(12);
  expect(tick(4.96, 5100)).toBe(160);
  expect(tick(5.15, 40)).toBe(166);
  expect(tick(0, 40)).toBe(12);
  expect(store.get(isPlayingAtom)).toBe(true);
  unmount();
});
