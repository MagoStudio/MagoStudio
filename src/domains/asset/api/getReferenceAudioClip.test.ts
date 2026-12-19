import { AxiosError, AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";

import { getReferenceAudioClip } from "./getReferenceAudioClip";
import { postReferenceAudioClip } from "./postReferenceAudioClip";

vi.mock("@/lib/backend-api-client", () => ({
  backendApiClient: { get: vi.fn(), post: vi.fn() }
}));

const clipAsset = (data: Record<string, unknown>) => ({
  id: "clip-1",
  name: "chorus.mp3",
  type: "AUDIO",
  filepath: "uploads/abc.mp3",
  data
});

const httpFailure = (status: number): AxiosError => {
  const error = new AxiosError("failed");
  error.response = { status } as AxiosResponse;
  return error;
};

describe("postReferenceAudioClip", () => {
  beforeEach(() => vi.mocked(backendApiClient.post).mockReset());

  it("sends name, extension and project and returns the reserved clip", async () => {
    vi.mocked(backendApiClient.post).mockResolvedValueOnce({
      data: {
        asset: clipAsset({ status: "pending_upload" }),
        s3_url: "https://s3/put"
      }
    });

    const reserved = await postReferenceAudioClip({
      fileName: "chorus.mp3",
      fileExtension: "mp3",
      projectId: "project-1"
    });

    expect(backendApiClient.post).toHaveBeenCalledWith("/assets/audio/upload", {
      name: "chorus.mp3",
      ext: "mp3",
      project_id: "project-1"
    });
    expect(reserved.asset.id).toBe("clip-1");
    expect(reserved.s3_url).toBe("https://s3/put");
  });
});

describe("getReferenceAudioClip", () => {
  beforeEach(() => vi.mocked(backendApiClient.get).mockReset());

  it("returns a ready clip with its length and playable url", async () => {
    vi.mocked(backendApiClient.get).mockResolvedValueOnce({
      data: {
        asset: clipAsset({ status: "ready", duration_s: 12.4 }),
        s3_url: "https://s3/get"
      }
    });

    await expect(getReferenceAudioClip("clip-1")).resolves.toMatchObject({
      isFileOnStorage: true,
      playableUrl: "https://s3/get",
      asset: { data: { status: "ready", duration_s: 12.4 } }
    });
  });

  it("returns a failed clip with the backend's reason", async () => {
    vi.mocked(backendApiClient.get).mockResolvedValueOnce({
      data: {
        asset: clipAsset({
          status: "failed",
          error: "the clip is 1.0 s; reference audio must be at least 2 s"
        }),
        s3_url: "https://s3/get"
      }
    });

    await expect(getReferenceAudioClip("clip-1")).resolves.toMatchObject({
      asset: {
        data: {
          status: "failed",
          error: "the clip is 1.0 s; reference audio must be at least 2 s"
        }
      }
    });
  });

  it("reports a file not yet on storage when the backend answers 412", async () => {
    vi.mocked(backendApiClient.get).mockRejectedValueOnce(httpFailure(412));

    await expect(getReferenceAudioClip("clip-1")).resolves.toEqual({
      isFileOnStorage: false
    });
  });

  it("rethrows any other failure", async () => {
    vi.mocked(backendApiClient.get).mockRejectedValueOnce(httpFailure(404));

    await expect(getReferenceAudioClip("clip-1")).rejects.toMatchObject({
      message: "failed"
    });
  });
});
