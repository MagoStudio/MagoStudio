import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@domains/asset/utils/cacheStorage", () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn()
}));
vi.mock("@app/utils/files/fetchFileBypassingPlaybackCache", () => ({
  fetchFileBypassingPlaybackCache: vi.fn()
}));

import { fetchFileBypassingPlaybackCache } from "@app/utils/files/fetchFileBypassingPlaybackCache";
import { cacheGet, cacheSet } from "@domains/asset/utils/cacheStorage";

import { getCachedShortFileBlob } from "./getCachedShortFileBlob";

const cacheGetMock = vi.mocked(cacheGet);
const cacheSetMock = vi.mocked(cacheSet);
const fetchFileMock = vi.mocked(fetchFileBypassingPlaybackCache);

const fileRequest = {
  cacheType: "video" as const,
  cacheKey: "asset-1",
  fileUrl: "https://signed.example/video.mp4?X-Amz-Signature=first"
};

describe("getCachedShortFileBlob", () => {
  beforeEach(() => {
    cacheGetMock.mockReset();
    cacheSetMock.mockReset();
    fetchFileMock.mockReset();
    cacheSetMock.mockResolvedValue(undefined);
  });

  it("reads a cached file without downloading it again", async () => {
    const cachedFileBlob = new Blob(["cached"]);
    cacheGetMock.mockResolvedValueOnce(cachedFileBlob);

    await expect(getCachedShortFileBlob(fileRequest)).resolves.toBe(
      cachedFileBlob
    );
    expect(fetchFileMock).not.toHaveBeenCalled();
  });

  it("downloads a file not cached yet and caches it under the asset id", async () => {
    cacheGetMock.mockResolvedValueOnce(undefined);
    const fetchedFileBlob = new Blob(["fetched"]);
    fetchFileMock.mockResolvedValueOnce(new Response(fetchedFileBlob));

    const fileBlob = await getCachedShortFileBlob(fileRequest);

    expect(await fileBlob.text()).toBe("fetched");
    expect(fetchFileMock).toHaveBeenCalledWith(fileRequest.fileUrl);
    expect(cacheSetMock).toHaveBeenCalledWith("video", "asset-1", fileBlob);
  });

  it("does not cache an empty file", async () => {
    cacheGetMock.mockResolvedValueOnce(undefined);
    fetchFileMock.mockResolvedValueOnce(new Response(new Blob([])));

    await expect(getCachedShortFileBlob(fileRequest)).rejects.toThrow();
    expect(cacheSetMock).not.toHaveBeenCalled();
  });

  it("fails on an expired link without caching anything", async () => {
    cacheGetMock.mockResolvedValueOnce(undefined);
    fetchFileMock.mockResolvedValueOnce(new Response(null, { status: 403 }));

    await expect(getCachedShortFileBlob(fileRequest)).rejects.toThrow();
    expect(cacheSetMock).not.toHaveBeenCalled();
  });
});
