import { beforeEach, expect, it, vi } from "vitest";

import { postProjectSoundtrackEnhancePrompt } from "./postProjectSoundtrackEnhancePrompt";

const mocks = vi.hoisted(() => ({
  settings: vi.fn(),
  local: vi.fn(),
  mirror: vi.fn(),
  post: vi.fn(),
  signedIn: vi.fn()
}));
vi.mock("@/platform/localDesktop", () => ({
  isLocalApp: true,
  getLocalDesktopApi: () => ({
    comfy: { get: mocks.settings },
    vlm: { enhancePrompt: mocks.local }
  })
}));
vi.mock("@/platform/cloudAccount", () => ({
  isCloudAccountActive: mocks.signedIn
}));
vi.mock("@/lib/backend-api-client", () => ({
  backendApiClient: { post: mocks.post }
}));
vi.mock("./resolveSoundtrackProjectId", () => ({
  resolveSoundtrackProjectId: mocks.mirror
}));

const request = { projectId: "film", prompt: "", durationSeconds: 12 };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.local.mockResolvedValue({ enhanced_prompt: "Piano" });
  mocks.settings.mockResolvedValue({ textModelProvider: "cloud" });
  mocks.signedIn.mockReturnValue(true);
});
it.each([
  [true, "local"],
  [false, "cloud"]
])(
  "keeps the film local for signed-in=%s and %s",
  async (signedIn, provider) => {
    mocks.signedIn.mockReturnValue(signedIn);
    mocks.settings.mockResolvedValue({ textModelProvider: provider });
    expect(await postProjectSoundtrackEnhancePrompt(request)).toBe("Piano");
    expect(mocks.local).toHaveBeenCalledWith({
      version: "soundtrack",
      query: "",
      projectId: "film",
      durationSeconds: 12
    });
    expect(mocks.mirror).not.toHaveBeenCalled();
    expect(mocks.post).not.toHaveBeenCalled();
  }
);
it("never falls back to local after a Cloud failure", async () => {
  mocks.mirror.mockResolvedValue("mirrored");
  mocks.post.mockRejectedValue(new Error("Cloud failed"));
  await expect(postProjectSoundtrackEnhancePrompt(request)).rejects.toThrow(
    "Cloud failed"
  );
  expect(mocks.post).toHaveBeenCalledWith(
    "/projects/mirrored/soundtrack/enhance-prompt",
    { prompt: "", duration_s: 12 }
  );
  expect(mocks.local).not.toHaveBeenCalled();
});
