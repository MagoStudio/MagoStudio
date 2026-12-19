import { beforeEach, describe, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";

import { postGenerateProjectShots } from "./postGenerateProjectShots";

vi.mock("@/lib/backend-api-client", () => ({
  backendApiClient: { post: vi.fn() }
}));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(backendApiClient.post).mockResolvedValue({ data: {} });
});

const sentBody = () => vi.mocked(backendApiClient.post).mock.calls[0][1];

describe("postGenerateProjectShots", () => {
  it("marks a free scene preview with preview: true", async () => {
    await postGenerateProjectShots({
      projectId: "project",
      isDryRun: false,
      outputSize: [854, 480],
      videoSettings: { engine: "v9.1.0" },
      isScenePreview: true
    });

    expect(sentBody()).toMatchObject({ preview: true });
  });

  it("sends no preview field for a Generate", async () => {
    await postGenerateProjectShots({
      projectId: "project",
      isDryRun: false,
      outputSize: [1280, 720],
      videoSettings: { engine: "seedance_2_5" }
    });

    expect(sentBody()).not.toHaveProperty("preview");
  });
});

vi.mock("../projectOrigin", () => ({
  isLocalScriptProject: async () => false
}));
