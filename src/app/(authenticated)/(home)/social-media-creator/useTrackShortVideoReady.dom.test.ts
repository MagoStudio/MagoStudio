import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTrackShortVideoReady } from "./useTrackShortVideoReady";

const mocks = vi.hoisted(() => ({ track: vi.fn() }));

vi.mock("@amplitude/analytics-browser", () => ({ track: mocks.track }));

type HookProps = Parameters<typeof useTrackShortVideoReady>[0];

const VIDEO_MAKING_STARTED_AT = Date.parse("2026-12-17T10:00:00Z");
const VIDEO_FINISHED_AT = Date.parse("2026-12-17T10:04:30Z");

const VIDEO_BEING_MADE: HookProps = {
  shortId: "short-a",
  isShortLocal: false,
  hasShortLoaded: true,
  isShortVideoBeingRendered: true,
  shortPipelineStatus: "running",
  finalVideoAssetId: null,
  videoMakingStartedAt: VIDEO_MAKING_STARTED_AT
};
const VIDEO_FINISHED: HookProps = {
  shortId: "short-a",
  isShortLocal: false,
  hasShortLoaded: true,
  isShortVideoBeingRendered: false,
  shortPipelineStatus: "done",
  finalVideoAssetId: "video-1",
  videoMakingStartedAt: null
};

const renderTracking = (initialProps: HookProps) =>
  renderHook((props: HookProps) => useTrackShortVideoReady(props), {
    initialProps
  });

describe("useTrackShortVideoReady", () => {
  let isTabHidden = false;

  beforeEach(() => {
    isTabHidden = false;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => isTabHidden
    });
    vi.useFakeTimers();
    vi.setSystemTime(VIDEO_FINISHED_AT);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("records the video once, with how long the user waited", () => {
    const { rerender } = renderTracking(VIDEO_BEING_MADE);

    rerender(VIDEO_FINISHED);
    rerender({ ...VIDEO_FINISHED, finalVideoAssetId: "video-1-fresh-link" });

    expect(mocks.track).toHaveBeenCalledOnce();
    expect(mocks.track).toHaveBeenCalledWith("stories_video_ready", {
      project_id: "short-a",
      is_guest: false,
      asset_id: "video-1",
      wait_seconds: 270,
      is_tab_visible: true
    });
  });

  it("says the tab was hidden when the user waited in another tab", () => {
    const { rerender } = renderTracking(VIDEO_BEING_MADE);
    isTabHidden = true;

    rerender(VIDEO_FINISHED);

    expect(mocks.track).toHaveBeenCalledWith(
      "stories_video_ready",
      expect.objectContaining({ is_tab_visible: false })
    );
  });

  it("has no wait time when the start is unknown", () => {
    const { rerender } = renderTracking({
      ...VIDEO_BEING_MADE,
      videoMakingStartedAt: null
    });

    rerender(VIDEO_FINISHED);

    expect(mocks.track).toHaveBeenCalledWith(
      "stories_video_ready",
      expect.objectContaining({ wait_seconds: null })
    );
  });

  it("records nothing when the run fails", () => {
    const { rerender } = renderTracking(VIDEO_BEING_MADE);

    rerender({ ...VIDEO_FINISHED, shortPipelineStatus: "failed" });

    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("records nothing when the page opens on a finished video", () => {
    const { rerender } = renderTracking({
      ...VIDEO_FINISHED,
      hasShortLoaded: false,
      shortPipelineStatus: undefined
    });

    rerender(VIDEO_FINISHED);

    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("records nothing when the user switches to another short that is finished", () => {
    const { rerender } = renderTracking(VIDEO_BEING_MADE);

    rerender({ ...VIDEO_FINISHED, shortId: "short-b" });

    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("records nothing for a Story made on this computer", () => {
    const { rerender } = renderTracking({
      ...VIDEO_BEING_MADE,
      isShortLocal: true
    });

    rerender({ ...VIDEO_FINISHED, isShortLocal: true });

    expect(mocks.track).not.toHaveBeenCalled();
  });
});
