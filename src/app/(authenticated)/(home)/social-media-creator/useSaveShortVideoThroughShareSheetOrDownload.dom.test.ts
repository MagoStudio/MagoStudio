import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { createElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSaveShortVideoThroughShareSheetOrDownload } from "./useSaveShortVideoThroughShareSheetOrDownload";

const mocks = vi.hoisted(() => ({
  fetchFileBypassingPlaybackCache: vi.fn(),
  downloadFile: vi.fn(),
  triggerBlobDownload: vi.fn(),
  track: vi.fn(),
  reportShortVideoDownload: vi.fn()
}));

vi.mock("@amplitude/analytics-browser", () => ({ track: mocks.track }));
vi.mock("@domains/shorts/useReportShortVideoDownload", () => ({
  useReportShortVideoDownload: () => ({
    mutate: mocks.reportShortVideoDownload
  })
}));

vi.mock("@app/utils/files/fetchFileBypassingPlaybackCache", () => ({
  fetchFileBypassingPlaybackCache: mocks.fetchFileBypassingPlaybackCache
}));
vi.mock("@hooks/files/utils", () => ({
  downloadFile: mocks.downloadFile,
  triggerBlobDownload: mocks.triggerBlobDownload
}));

const VIDEO_URL = "https://cdn.example/story.mp4?signature=abc";
const FILENAME = "Pip.mp4";
const VIDEO_TO_SAVE = {
  isShortLocal: false,
  shortId: "short-a",
  assetId: "video-1",
  videoUrl: VIDEO_URL,
  filename: FILENAME
};

const expectOneDownloadRecorded = () => {
  expect(mocks.track).toHaveBeenCalledOnce();
  expect(mocks.track).toHaveBeenCalledWith("stories_video_download", {
    project_id: "short-a",
    is_guest: false,
    asset_id: "video-1"
  });
  expect(mocks.reportShortVideoDownload).toHaveBeenCalledOnce();
  expect(mocks.reportShortVideoDownload).toHaveBeenCalledWith({
    projectId: "short-a",
    assetId: "video-1"
  });
};

const IPHONE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID_USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const MAC_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const stubDevice = ({
  userAgent,
  isPointerCoarse,
  canShareFiles
}: {
  userAgent: string;
  isPointerCoarse: boolean;
  canShareFiles: boolean;
}) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(pointer: coarse)" && isPointerCoarse
    }))
  );
  const shareMock = vi.fn(async () => {});
  vi.stubGlobal("navigator", {
    userAgent,
    maxTouchPoints: isPointerCoarse ? 5 : 0,
    canShare: vi.fn(() => canShareFiles),
    share: shareMock
  });
  return shareMock;
};

const renderSaveShortVideo = () => {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return renderHook(() => useSaveShortVideoThroughShareSheetOrDownload(), {
    wrapper
  }).result.current;
};

describe("useSaveShortVideoThroughShareSheetOrDownload", () => {
  beforeEach(() => {
    mocks.downloadFile.mockResolvedValue(true);
    mocks.fetchFileBypassingPlaybackCache.mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["video"], { type: "video/mp4" })
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("only loads the video file on the first tap on an iPhone, then opens the share sheet on the next tap", async () => {
    const share = stubDevice({
      userAgent: IPHONE_USER_AGENT,
      isPointerCoarse: true,
      canShareFiles: true
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo(VIDEO_TO_SAVE);

    expect(mocks.fetchFileBypassingPlaybackCache).toHaveBeenCalledOnce();
    expect(share).not.toHaveBeenCalled();
    expect(mocks.track).not.toHaveBeenCalled();
    expect(mocks.reportShortVideoDownload).not.toHaveBeenCalled();

    await saveShortVideo(VIDEO_TO_SAVE);

    expect(mocks.fetchFileBypassingPlaybackCache).toHaveBeenCalledOnce();
    expect(share).toHaveBeenCalledOnce();
    expectOneDownloadRecorded();
  });

  it("falls back to the plain download on an iPhone when the video file failed to load", async () => {
    mocks.fetchFileBypassingPlaybackCache.mockRejectedValue(
      new TypeError("Failed to fetch")
    );
    const share = stubDevice({
      userAgent: IPHONE_USER_AGENT,
      isPointerCoarse: true,
      canShareFiles: true
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo(VIDEO_TO_SAVE);
    await saveShortVideo(VIDEO_TO_SAVE);

    expect(share).not.toHaveBeenCalled();
    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
  });

  it("downloads on the first tap on an Android phone, without the share sheet", async () => {
    const share = stubDevice({
      userAgent: ANDROID_USER_AGENT,
      isPointerCoarse: true,
      canShareFiles: true
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo(VIDEO_TO_SAVE);

    expect(share).not.toHaveBeenCalled();
    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
  });

  it("downloads on the first tap on an iPhone whose browser cannot share files", async () => {
    stubDevice({
      userAgent: IPHONE_USER_AGENT,
      isPointerCoarse: true,
      canShareFiles: false
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo(VIDEO_TO_SAVE);

    expect(mocks.fetchFileBypassingPlaybackCache).not.toHaveBeenCalled();
    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
  });

  it("downloads on the first click on a computer, without loading the file first", async () => {
    stubDevice({
      userAgent: MAC_USER_AGENT,
      isPointerCoarse: false,
      canShareFiles: true
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo(VIDEO_TO_SAVE);

    expect(mocks.fetchFileBypassingPlaybackCache).not.toHaveBeenCalled();
    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
    expectOneDownloadRecorded();
  });

  it.each([true, false])(
    "does not report a failed download with coarse pointer %s",
    async (isPointerCoarse) => {
      stubDevice({
        userAgent: isPointerCoarse ? ANDROID_USER_AGENT : MAC_USER_AGENT,
        isPointerCoarse,
        canShareFiles: false
      });
      mocks.downloadFile.mockResolvedValue(false);
      await renderSaveShortVideo()(VIDEO_TO_SAVE);
      expect(mocks.downloadFile).toHaveBeenCalledOnce();
      expect(mocks.track).not.toHaveBeenCalled();
      expect(mocks.reportShortVideoDownload).not.toHaveBeenCalled();
    }
  );

  it("records no download when the user closes the share sheet", async () => {
    const share = stubDevice({
      userAgent: IPHONE_USER_AGENT,
      isPointerCoarse: true,
      canShareFiles: true
    });
    share.mockRejectedValue(new DOMException("closed", "AbortError"));
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo(VIDEO_TO_SAVE);
    await saveShortVideo(VIDEO_TO_SAVE);

    expect(share).toHaveBeenCalledOnce();
    expect(mocks.track).not.toHaveBeenCalled();
    expect(mocks.reportShortVideoDownload).not.toHaveBeenCalled();
  });

  it("records the download in the browser only when the video has no short", async () => {
    stubDevice({
      userAgent: MAC_USER_AGENT,
      isPointerCoarse: false,
      canShareFiles: true
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo({ ...VIDEO_TO_SAVE, shortId: undefined });

    expect(mocks.track).toHaveBeenCalledOnce();
    expect(mocks.reportShortVideoDownload).not.toHaveBeenCalled();
  });

  it("downloads a Story made on this computer without recording it", async () => {
    stubDevice({
      userAgent: MAC_USER_AGENT,
      isPointerCoarse: false,
      canShareFiles: true
    });
    const saveShortVideo = renderSaveShortVideo();

    await saveShortVideo({ ...VIDEO_TO_SAVE, isShortLocal: true });

    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
    expect(mocks.track).not.toHaveBeenCalled();
    expect(mocks.reportShortVideoDownload).not.toHaveBeenCalled();
  });
});
