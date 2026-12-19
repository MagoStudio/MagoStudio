import { beforeEach, it, expect, vi } from "vitest";

import { startLocalStory } from "./startLocalStory";

const projects = vi.hoisted(() => ({
  create: vi.fn(),
  get: vi.fn(),
  delete: vi.fn()
}));
vi.mock("@/platform/localDesktop", () => ({
  getLocalDesktopApi: () => ({ projects })
}));

beforeEach(() => {
  vi.clearAllMocks();
  projects.create.mockResolvedValue({ id: "story" });
});
const failure = async () => {
  throw new Error("Import failed");
};
it("discards only the newly created pending Project on an import failure", async () => {
  projects.get.mockResolvedValue({
    origin: "local",
    settings: { local_story_pending: true }
  });
  await expect(startLocalStory("Cat", "model", failure)).rejects.toThrow(
    "Import failed"
  );
  expect(projects.delete).toHaveBeenCalledExactlyOnceWith("story");
});
it("recovers a Story already saved before a lost reply", async () => {
  projects.get.mockResolvedValue({
    origin: "local",
    settings: { local_story: { id: "story" } }
  });
  await expect(startLocalStory("Cat", "model", failure)).resolves.toBe("story");
  expect(projects.delete).not.toHaveBeenCalled();
});
