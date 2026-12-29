import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { saveVideoThroughShareSheetOrDownload } from "./saveVideoThroughShareSheetOrDownload";

const mocks = vi.hoisted(() => ({
  fetchFileBypassingPlaybackCache: vi.fn(),
  downloadFile: vi.fn(),
  triggerBlobDownload: vi.fn()
}));

vi.mock("@app/utils/files/fetchFileBypassingPlaybackCache", () => ({
  fetchFileBypassingPlaybackCache: mocks.fetchFileBypassingPlaybackCache
}));
vi.mock("@hooks/files/utils", () => ({
  downloadFile: mocks.downloadFile,
  triggerBlobDownload: mocks.triggerBlobDownload
}));

const VIDEO_URL = "https://cdn.example/story.mp4";
const FILENAME = "Pip.mp4";

const stubPrimaryPointer = (pointer: "coarse" | "fine") =>
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(pointer: coarse)" && pointer === "coarse"
    }))
  );

const stubShareSheet = ({
  canShareFiles,
  share
}: {
  canShareFiles: boolean;
  share: () => Promise<void>;
}) => {
  const shareMock = vi.fn(share);
  vi.stubGlobal("navigator", {
    canShare: vi.fn(() => canShareFiles),
    share: shareMock
  });
  return shareMock;
};

describe("saveVideoThroughShareSheetOrDownload", () => {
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

  it("downloads the file as before on a computer, without the share sheet", async () => {
    stubPrimaryPointer("fine");
    const share = stubShareSheet({
      canShareFiles: true,
      share: async () => {}
    });

    await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME
    });

    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
    expect(share).not.toHaveBeenCalled();
  });

  it("opens the share sheet with the video file on a phone or tablet", async () => {
    stubPrimaryPointer("coarse");
    const share = stubShareSheet({
      canShareFiles: true,
      share: async () => {}
    });

    await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME
    });

    const sharedFile = (
      share.mock.calls[0] as unknown as [{ files: File[] }]
    )[0].files[0];
    expect(sharedFile.name).toBe(FILENAME);
    expect(sharedFile.type).toBe("video/mp4");
    expect(mocks.triggerBlobDownload).not.toHaveBeenCalled();
    expect(mocks.downloadFile).not.toHaveBeenCalled();
  });

  it("shares the file from the given fetch, so a fetch already running is reused", async () => {
    stubPrimaryPointer("coarse");
    const share = stubShareSheet({
      canShareFiles: true,
      share: async () => {}
    });
    const fetchVideoBlob = vi.fn(
      async () => new Blob(["early"], { type: "video/mp4" })
    );

    await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME,
      fetchVideoBlob
    });

    expect(fetchVideoBlob).toHaveBeenCalledWith(VIDEO_URL);
    expect(mocks.fetchFileBypassingPlaybackCache).not.toHaveBeenCalled();
    expect(share).toHaveBeenCalledOnce();
  });

  it("saves nothing when the user closes the share sheet", async () => {
    stubPrimaryPointer("coarse");
    stubShareSheet({
      canShareFiles: true,
      share: () => Promise.reject(new DOMException("closed", "AbortError"))
    });

    const { wasVideoSaved } = await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME
    });

    expect(wasVideoSaved).toBe(false);
    expect(mocks.triggerBlobDownload).not.toHaveBeenCalled();
  });

  it("downloads the fetched file when the browser refuses the share sheet after a slow fetch", async () => {
    stubPrimaryPointer("coarse");
    stubShareSheet({
      canShareFiles: true,
      share: () =>
        Promise.reject(new DOMException("too late", "NotAllowedError"))
    });

    const { wasVideoSaved } = await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME
    });

    expect(wasVideoSaved).toBe(true);
    expect(mocks.triggerBlobDownload).toHaveBeenCalledWith(
      expect.any(Blob),
      FILENAME
    );
  });

  it("downloads the fetched file when the browser cannot share files", async () => {
    stubPrimaryPointer("coarse");
    const share = stubShareSheet({
      canShareFiles: false,
      share: async () => {}
    });

    await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME
    });

    expect(share).not.toHaveBeenCalled();
    expect(mocks.triggerBlobDownload).toHaveBeenCalledWith(
      expect.any(Blob),
      FILENAME
    );
  });

  it("falls back to the plain download when the video cannot be fetched", async () => {
    stubPrimaryPointer("coarse");
    mocks.downloadFile.mockResolvedValue(false);
    mocks.fetchFileBypassingPlaybackCache.mockRejectedValue(
      new TypeError("Failed to fetch")
    );
    const share = stubShareSheet({
      canShareFiles: true,
      share: async () => {}
    });

    const result = await saveVideoThroughShareSheetOrDownload({
      videoUrl: VIDEO_URL,
      filename: FILENAME
    });

    expect(result.wasVideoSaved).toBe(false);
    expect(share).not.toHaveBeenCalled();
    expect(mocks.downloadFile).toHaveBeenCalledWith(VIDEO_URL, FILENAME);
  });
});
