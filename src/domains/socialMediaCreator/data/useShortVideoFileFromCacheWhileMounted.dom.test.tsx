import { cacheGet } from "@domains/asset/utils/cacheStorage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCachedShortFileBlob } from "../utils/getCachedShortFileBlob";

import { useShortVideoFileFromCacheWhileMounted } from "./useShortVideoFileFromCacheWhileMounted";

vi.mock("@domains/asset/utils/cacheStorage", () => ({ cacheGet: vi.fn() }));
vi.mock("../utils/getCachedShortFileBlob", () => ({
  getCachedShortFileBlob: vi.fn()
}));

const renderVideoFile = () => {
  const queryClient = new QueryClient();
  return renderHook(
    () =>
      useShortVideoFileFromCacheWhileMounted({
        assetId: "video-1",
        signedVideoUrl: "https://files.test/video.mp4"
      }),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  ).result;
};

describe("useShortVideoFileFromCacheWhileMounted", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:video");
    URL.revokeObjectURL = vi.fn();
  });

  it("knows the size of a cached video without downloading it", async () => {
    vi.mocked(cacheGet).mockResolvedValue(new Blob(["12345"]));

    const videoFile = renderVideoFile();

    await waitFor(() => expect(videoFile.current.videoFileSizeBytes).toBe(5));
    expect(videoFile.current.cachedVideoObjectUrl).toBe("blob:video");
    expect(getCachedShortFileBlob).not.toHaveBeenCalled();
  });

  it("learns the size once a video that is not cached has downloaded", async () => {
    vi.mocked(cacheGet).mockResolvedValue(undefined);
    vi.mocked(getCachedShortFileBlob).mockResolvedValue(new Blob(["123"]));

    const videoFile = renderVideoFile();

    await waitFor(() => expect(videoFile.current.videoFileSizeBytes).toBe(3));
    expect(videoFile.current.cachedVideoObjectUrl).toBeNull();
  });

  it("has no size when the download fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.mocked(cacheGet).mockResolvedValue(undefined);
    vi.mocked(getCachedShortFileBlob).mockRejectedValue(new Error("offline"));

    const videoFile = renderVideoFile();

    await waitFor(() => expect(console.warn).toHaveBeenCalled(), {
      timeout: 9000
    });
    expect(videoFile.current.videoFileSizeBytes).toBeNull();
  }, 10000);
});
