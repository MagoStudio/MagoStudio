import { describe, expect, it } from "vitest";

import { cachedShortFile, shorts, shortVideoFile } from "./shorts";

describe("shorts query keys", () => {
  it("nests every shorts key under one prefix, so one invalidation covers them all", () => {
    for (const shortsKey of [
      shorts.list(),
      shorts.byProjectId("p1"),
      shorts.chatByProjectId("p1")
    ]) {
      expect(shortsKey[0]).toBe(shorts.all[0]);
    }
  });

  it("keeps a short and its chat apart, so refetching one does not refetch the other", () => {
    expect(shorts.byProjectId("p1")).not.toEqual(shorts.chatByProjectId("p1"));
  });

  it("keeps a video file out of the shorts prefix, so refreshing a short does not download the video again", () => {
    expect(
      shortVideoFile.byVideoUrlIgnoringSignature("https://cdn.example/a.mp4")[0]
    ).not.toBe(shorts.all[0]);
  });

  it("gives one video the same key after its link is signed again", () => {
    expect(
      shortVideoFile.byVideoUrlIgnoringSignature(
        "https://cdn.example/a.mp4?X-Amz-Signature=first"
      )
    ).toEqual(
      shortVideoFile.byVideoUrlIgnoringSignature(
        "https://cdn.example/a.mp4?X-Amz-Signature=second"
      )
    );
  });

  it("keeps a cached file out of the shorts prefix, so a fresh signed link does not download it again", () => {
    expect(cachedShortFile.videoDownloadByAssetId("asset-1")[0]).not.toBe(
      shorts.all[0]
    );
  });

  it("keeps a video and its thumbnail apart, though they share an asset id", () => {
    expect(cachedShortFile.videoDownloadByAssetId("asset-1")).not.toEqual(
      cachedShortFile.thumbnailByAssetId("asset-1", "first-attempt")
    );
  });
});
