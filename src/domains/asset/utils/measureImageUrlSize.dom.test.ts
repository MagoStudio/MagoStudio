import { afterEach, describe, expect, it, vi } from "vitest";

import { measureImageUrlSize } from "./measureImageUrlSize";

const stubImageThatLoads = (outcome: {
  naturalWidth: number;
  naturalHeight: number;
  fails?: boolean;
}) => {
  class LoadingImage {
    naturalWidth = outcome.naturalWidth;
    naturalHeight = outcome.naturalHeight;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_imageUrl: string) {
      queueMicrotask(() =>
        outcome.fails ? this.onerror?.() : this.onload?.()
      );
    }
  }
  vi.stubGlobal("Image", LoadingImage);
};

describe("measureImageUrlSize", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the image's own width and height", async () => {
    stubImageThatLoads({ naturalWidth: 1600, naturalHeight: 900 });

    await expect(measureImageUrlSize("https://image.png")).resolves.toEqual([
      1600, 900
    ]);
  });

  it("rejects an image that fails to load", async () => {
    stubImageThatLoads({ naturalWidth: 0, naturalHeight: 0, fails: true });

    await expect(measureImageUrlSize("https://broken.png")).rejects.toThrow();
  });

  it("rejects an image that loads with no size", async () => {
    stubImageThatLoads({ naturalWidth: 0, naturalHeight: 0 });

    await expect(measureImageUrlSize("https://empty.svg")).rejects.toThrow();
  });
});
