import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { postReferenceAudioClip } from "../api/postReferenceAudioClip";
import { uploadAssetToS3 } from "../api/putAssetOnS3";
import { putReferenceAudioClipConfirmation } from "../api/putReferenceAudioClipConfirmation";

import { useUploadReferenceAudioClip } from "./useUploadReferenceAudioClip";

vi.mock("../api/postReferenceAudioClip", () => ({
  postReferenceAudioClip: vi.fn()
}));
vi.mock("../api/putReferenceAudioClipConfirmation", () => ({
  putReferenceAudioClipConfirmation: vi.fn()
}));
vi.mock("../api/putAssetOnS3", () => ({ uploadAssetToS3: vi.fn() }));

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    {
      client: new QueryClient({
        defaultOptions: { mutations: { retry: false } }
      })
    },
    children
  );

const chorusFile = new File(["sound"], "chorus.mp3", { type: "audio/mpeg" });

describe("useUploadReferenceAudioClip", () => {
  beforeEach(() => {
    vi.mocked(postReferenceAudioClip).mockReset();
    vi.mocked(putReferenceAudioClipConfirmation).mockReset();
    vi.mocked(uploadAssetToS3).mockReset();
  });

  it("reserves, reports the id, stores the file, then confirms", async () => {
    const callOrder: string[] = [];
    vi.mocked(postReferenceAudioClip).mockImplementation(async () => {
      callOrder.push("reserve");
      return {
        asset: {
          id: "clip-1",
          name: "chorus.mp3",
          type: "AUDIO",
          data: { status: "pending_upload" }
        },
        s3_url: "https://s3/put"
      };
    });
    vi.mocked(uploadAssetToS3).mockImplementation(async () => {
      callOrder.push("store");
    });
    vi.mocked(putReferenceAudioClipConfirmation).mockImplementation(
      async () => {
        callOrder.push("confirm");
      }
    );
    const onClipReserved = vi.fn((assetId: string) => {
      callOrder.push(`reserved:${assetId}`);
    });

    const { result } = renderHook(() => useUploadReferenceAudioClip(), {
      wrapper
    });
    let uploadedAssetId: string | undefined;
    await act(async () => {
      uploadedAssetId = await result.current.mutateAsync({
        file: chorusFile,
        projectId: "project-1",
        onClipReserved
      });
    });

    expect(uploadedAssetId).toBe("clip-1");
    expect(callOrder).toEqual([
      "reserve",
      "reserved:clip-1",
      "store",
      "confirm"
    ]);
    expect(postReferenceAudioClip).toHaveBeenCalledWith({
      fileName: "chorus.mp3",
      fileExtension: "mp3",
      projectId: "project-1"
    });
    expect(uploadAssetToS3).toHaveBeenCalledWith({
      s3_url: "https://s3/put",
      file: chorusFile,
      contentType: "audio/mpeg"
    });
    expect(putReferenceAudioClipConfirmation).toHaveBeenCalledWith("clip-1");
  });

  it("rejects an unsupported file without calling the backend", async () => {
    const { result } = renderHook(() => useUploadReferenceAudioClip(), {
      wrapper
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          file: new File(["x"], "clip.aac", { type: "audio/aac" }),
          projectId: "project-1",
          onClipReserved: vi.fn()
        })
      ).rejects.toThrow("Unsupported audio file: clip.aac");
    });
    expect(postReferenceAudioClip).not.toHaveBeenCalled();
  });
});
