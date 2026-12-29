import { afterEach, expect, it, vi } from "vitest";

import { isLocalMediaFileMissing } from "./isLocalMediaFileMissing";

afterEach(() => vi.unstubAllGlobals());

it.each([
  { status: 404, isMissing: true },
  { status: 200, isMissing: false }
])("reads status $status of a local file", async ({ status, isMissing }) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status }));
  await expect(
    isLocalMediaFileMissing("mago-media://asset/clip")
  ).resolves.toBe(isMissing);
});

it("does not request files that are not local", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  await expect(
    isLocalMediaFileMissing("https://example.com/clip.mp4")
  ).resolves.toBe(false);
  expect(request).not.toHaveBeenCalled();
});

it("does not call a file missing when the check itself fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("aborted")));
  await expect(
    isLocalMediaFileMissing("mago-media://asset/clip")
  ).resolves.toBe(false);
});
