import { snapWholeSecondFrameRange } from "@domains/renders/utils/snapWholeSecondFrameRange";
import { trackRangeAtom } from "@store/atoms/trackRangeAtom";
import { renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRangeSideEffects } from "./useRangeSideEffects";

const FPS = 24;
const SHOT_MAX_FRAMES = 999;

const savedRangeByShotId: Record<
  string,
  { rangeMin: number; rangeMax: number }
> = { "shot-with-saved-range": { rangeMin: 24, rangeMax: 95 } };

vi.mock("@hooks/userLocalStorage/useLocalStorageProjectSettings", () => ({
  useLocalStorageProjectSettings: (
    _projectId: string | undefined,
    shotId: string | undefined
  ) => ({
    projectSettings: shotId ? savedRangeByShotId[shotId] : undefined,
    setProjectSettings: vi.fn()
  })
}));
vi.mock("@hooks/tracking/trackingUtils", () => ({
  trackingWithProjectId: { timelineActions: { rangeSelector: vi.fn() } }
}));
vi.mock("@store/renderSettingsStore", async () => {
  const { atom } = await import("jotai");
  const { DEFAULT_RENDER_MODEL } = await import("@models/video/constants");
  const selectedModelAtom = atom(DEFAULT_RENDER_MODEL);
  return { useRenderSettingsAtoms: () => ({ selectedModelAtom }) };
});

const snapRange = (range: [number, number]) =>
  snapWholeSecondFrameRange(
    range,
    { firstFrame: 0, endFrameExclusive: SHOT_MAX_FRAMES + 1 },
    FPS,
    2,
    45
  );

const renderRangeSideEffects = (store: ReturnType<typeof createStore>) =>
  renderHook(
    ({ selectedShotId, shotMaxFrames }) =>
      useRangeSideEffects({
        snapRange,
        shotMaxFrames,
        selectedProjectId: "project",
        selectedShotId,
        minRangeLength: 47,
        maxRangeLength: 1079,
        fps: FPS
      }),
    {
      initialProps: {
        selectedShotId: undefined as string | undefined,
        shotMaxFrames: 0
      },
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(Provider, { store }, children)
    }
  );

describe("useRangeSideEffects on a model that takes whole seconds only", () => {
  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
  });

  it("restores the saved range when the Shot and its Input Track resolve together", () => {
    const { rerender } = renderRangeSideEffects(store);

    rerender({
      selectedShotId: "shot-with-saved-range",
      shotMaxFrames: SHOT_MAX_FRAMES
    });

    expect(store.get(trackRangeAtom)).toEqual([24, 95]);
  });

  it("snaps the default range of a Shot without a saved range", () => {
    const { rerender } = renderRangeSideEffects(store);

    rerender({
      selectedShotId: "shot-without-saved-range",
      shotMaxFrames: SHOT_MAX_FRAMES
    });

    expect(store.get(trackRangeAtom)).toEqual([0, 119]);
  });
});
