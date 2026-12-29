import { afterEach, expect, it, vi } from "vitest";

import { fetchProjectList } from "./fetchProjectList";

vi.mock("@/platform/localDesktop", () => ({
  isLocalApp: true,
  getLocalDesktopApi: () => window.mago
}));

afterEach(() => {
  Reflect.deleteProperty(window, "mago");
});

it("keeps local covers while avoiding external and proxied cloud thumbnails offline", async () => {
  const covers = [
    "https://bucket.s3.amazonaws.com/remote.png",
    "mago-media://cloud-storage/?url=remote",
    "mago-media://thumbnail/local",
    "mago-media://script-project-thumbnail/local"
  ];
  const list = async () =>
    covers.map((preview_url, index) => ({
      id: String(index),
      name: "Test",
      created_at: "2026-01-01",
      updated_at: "2026-01-01",
      total_renders: 0,
      total_img2img: 1,
      timeline_count: 1,
      preview_url
    }));
  const account = { mode: "offline" };
  Object.defineProperty(window, "mago", {
    configurable: true,
    value: { account, projects: { list } }
  });
  expect(
    (await fetchProjectList()).items.map((item) => item.preview_url)
  ).toEqual([null, null, ...covers.slice(2)]);
  account.mode = "cloud";
  expect(
    (await fetchProjectList()).items.map((item) => item.preview_url)
  ).toEqual([
    "mago-media://cloud-storage/?url=" + encodeURIComponent(covers[0]),
    ...covers.slice(1)
  ]);
});
