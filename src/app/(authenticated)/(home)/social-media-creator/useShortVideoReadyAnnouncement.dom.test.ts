import { i18n } from "@config/i18n";
import { ShortPipelineStatus } from "@schemas/short";
import { act, renderHook } from "@testing-library/react";
import { getNotificationSoundPath } from "@utils/notificationSound";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useShortVideoReadyAnnouncement } from "./useShortVideoReadyAnnouncement";

const USUAL_TAB_TITLE = "Mago.studio";
const SIDEBAR_RENDER_FINISHED_TAB_TITLE =
  "🟢 New render finished | Mago.studio";
const VIDEO_READY_TAB_TITLE = i18n.t(
  "social_media_creator.videoWait.readyTabTitle"
);

let isTabHidden = false;
const playedSoundSources: string[] = [];

class RecordingAudio {
  constructor(private readonly soundSource: string) {}

  play() {
    playedSoundSources.push(this.soundSource);
    return Promise.resolve();
  }
}

const setTabHidden = (isHidden: boolean) => {
  isTabHidden = isHidden;
  document.dispatchEvent(new Event("visibilitychange"));
};

type HookProps = {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  isShortVideoBeingRendered: boolean;
  shortPipelineStatus: ShortPipelineStatus | undefined;
};

const VIDEO_BEING_MADE: HookProps = {
  shortId: "short-a",
  hasShortLoaded: true,
  isShortVideoBeingRendered: true,
  shortPipelineStatus: "running"
};
const VIDEO_FINISHED: HookProps = {
  shortId: "short-a",
  hasShortLoaded: true,
  isShortVideoBeingRendered: false,
  shortPipelineStatus: "done"
};
const VIDEO_FAILED: HookProps = {
  shortId: "short-a",
  hasShortLoaded: true,
  isShortVideoBeingRendered: false,
  shortPipelineStatus: "failed"
};
const OTHER_SHORT_ALREADY_FINISHED: HookProps = {
  shortId: "short-b",
  hasShortLoaded: true,
  isShortVideoBeingRendered: false,
  shortPipelineStatus: "done"
};

const renderWhileVideoIsBeingMade = () =>
  renderHook((props: HookProps) => useShortVideoReadyAnnouncement(props), {
    initialProps: VIDEO_BEING_MADE
  });

describe("useShortVideoReadyAnnouncement", () => {
  beforeEach(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => isTabHidden
    });
    isTabHidden = false;
    document.title = USUAL_TAB_TITLE;
    playedSoundSources.length = 0;
    vi.stubGlobal("Audio", RecordingAudio);
  });

  afterEach(() => {
    isTabHidden = false;
    vi.unstubAllGlobals();
  });

  it("says the video is ready when it finishes in a hidden tab", () => {
    const { rerender } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));

    rerender(VIDEO_FINISHED);

    expect(VIDEO_READY_TAB_TITLE).toBe("🟢 Your video is ready | Mago.studio");
    expect(document.title).toBe(VIDEO_READY_TAB_TITLE);
  });

  it("puts the usual title back when the user comes back to the tab", () => {
    const { rerender } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));
    rerender(VIDEO_FINISHED);

    act(() => setTabHidden(false));

    expect(document.title).toBe(USUAL_TAB_TITLE);
  });

  it("leaves the title alone when the video finishes in the open tab", () => {
    const { rerender } = renderWhileVideoIsBeingMade();

    rerender(VIDEO_FINISHED);

    expect(document.title).toBe(USUAL_TAB_TITLE);
  });

  it("leaves the title alone when the run fails", () => {
    const { rerender } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));

    rerender(VIDEO_FAILED);

    expect(document.title).toBe(USUAL_TAB_TITLE);
  });

  it("does not overwrite a title the sidebar set after it", () => {
    const { rerender } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));
    rerender(VIDEO_FINISHED);
    document.title = SIDEBAR_RENDER_FINISHED_TAB_TITLE;

    act(() => setTabHidden(false));

    expect(document.title).toBe(SIDEBAR_RENDER_FINISHED_TAB_TITLE);
  });

  it("puts the usual title back when the chat closes in a hidden tab", () => {
    const { rerender, unmount } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));
    rerender(VIDEO_FINISHED);

    unmount();

    expect(document.title).toBe(USUAL_TAB_TITLE);
  });

  it("plays the notification sound when the video finishes in the open tab", () => {
    const { rerender } = renderWhileVideoIsBeingMade();

    rerender(VIDEO_FINISHED);

    expect(playedSoundSources).toEqual([getNotificationSoundPath()]);
  });

  it("plays the notification sound when the video finishes in a hidden tab", () => {
    const { rerender } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));

    rerender(VIDEO_FINISHED);

    expect(playedSoundSources).toEqual([getNotificationSoundPath()]);
  });

  it("plays the sound once per finished video", () => {
    const { rerender } = renderWhileVideoIsBeingMade();

    rerender(VIDEO_FINISHED);
    rerender(VIDEO_FINISHED);

    expect(playedSoundSources).toHaveLength(1);
  });

  it("stays quiet when the run fails", () => {
    const { rerender } = renderWhileVideoIsBeingMade();

    rerender(VIDEO_FAILED);

    expect(playedSoundSources).toEqual([]);
  });

  it("stays quiet when the page opens on a video that already finished", () => {
    renderHook((props: HookProps) => useShortVideoReadyAnnouncement(props), {
      initialProps: VIDEO_FINISHED
    });

    expect(playedSoundSources).toEqual([]);
  });

  it("stays quiet when the user switches from a rendering Short to one that already finished", () => {
    const { rerender } = renderWhileVideoIsBeingMade();
    act(() => setTabHidden(true));

    rerender(OTHER_SHORT_ALREADY_FINISHED);

    expect(playedSoundSources).toEqual([]);
    expect(document.title).toBe(USUAL_TAB_TITLE);
  });
});
