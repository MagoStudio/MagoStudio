import { it, expect, vi } from "vitest";

import { postReferenceAudioClip } from "./postReferenceAudioClip";

const { post, mirror } = vi.hoisted(() => ({
  post: vi.fn(),
  mirror: vi.fn(async () => "mirror")
}));
vi.mock("@/lib/backend-api-client", () => ({ backendApiClient: { post } }));
vi.mock("@/platform/localDesktop", () => ({ isLocalApp: true }));
vi.mock("@domains/shot/utils/isCloudProject", () => ({
  isCloudProject: async (id: string) => id === "cloud"
}));
vi.mock("@domains/cloud/backendCloudApi", () => ({
  backendCloudApi: () => ({})
}));
vi.mock("@domains/cloud/ensureCloudMirrorOfLocalProject", () => ({
  ensureCloudMirrorOfLocalProject: mirror
}));
it.each([
  ["local", "mirror"],
  ["cloud", "cloud"]
])(
  "reserves reference audio against the right cloud project for %s",
  async (projectId, expected) => {
    post.mockResolvedValueOnce({
      data: {
        asset: {
          id: "a",
          name: "rain.wav",
          type: "AUDIO",
          data: { status: "pending_upload" }
        },
        s3_url: "https://cdn.example/audio"
      }
    });
    await postReferenceAudioClip({
      projectId,
      fileName: "rain.wav",
      fileExtension: "wav"
    });
    expect(post).toHaveBeenLastCalledWith("/assets/audio/upload", {
      project_id: expected,
      name: "rain.wav",
      ext: "wav"
    });
  }
);
