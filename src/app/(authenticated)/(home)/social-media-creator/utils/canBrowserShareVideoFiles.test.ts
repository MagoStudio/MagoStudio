import { afterEach, describe, expect, it, vi } from "vitest";

import { canBrowserShareVideoFiles } from "./canBrowserShareVideoFiles";

describe("canBrowserShareVideoFiles", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is true when the browser accepts a video file in the share sheet", () => {
    vi.stubGlobal("navigator", { canShare: vi.fn(() => true) });

    expect(canBrowserShareVideoFiles()).toBe(true);
  });

  it("is false when the browser refuses video files in the share sheet", () => {
    vi.stubGlobal("navigator", { canShare: vi.fn(() => false) });

    expect(canBrowserShareVideoFiles()).toBe(false);
  });

  it("is false when the browser has no share sheet", () => {
    vi.stubGlobal("navigator", {});

    expect(canBrowserShareVideoFiles()).toBe(false);
  });
});
