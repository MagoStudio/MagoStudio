import { describe, expect, it } from "vitest";

import { FetchedReferenceAudioClip } from "../api/getReferenceAudioClip";

import { toReferenceAudioClip } from "./toReferenceAudioClip";

const fetchedClip = (
  data: Extract<
    FetchedReferenceAudioClip,
    { isFileOnStorage: true }
  >["asset"]["data"]
): FetchedReferenceAudioClip => ({
  isFileOnStorage: true,
  playableUrl: "https://s3/get",
  asset: { id: "clip-1", name: "chorus.mp3", type: "AUDIO", data }
});

const mapClip = (
  overrides: Partial<Parameters<typeof toReferenceAudioClip>[0]>
) =>
  toReferenceAudioClip({
    assetId: "clip-1",
    fetchedClip: undefined,
    hasFetchFailed: false,
    uploadingFileName: undefined,
    ...overrides
  });

describe("toReferenceAudioClip", () => {
  it("shows an upload in progress with its local file name", () => {
    expect(
      mapClip({
        uploadingFileName: "chorus.mp3",
        fetchedClip: { isFileOnStorage: false }
      })
    ).toMatchObject({ status: "uploading", fileName: "chorus.mp3" });
  });

  it("shows a clip being prepared", () => {
    expect(
      mapClip({ fetchedClip: fetchedClip({ status: "processing" }) })
    ).toMatchObject({ status: "preparing", fileName: "chorus.mp3" });
  });

  it("shows a ready clip with its length and playable url", () => {
    expect(
      mapClip({
        fetchedClip: fetchedClip({ status: "ready", duration_s: 12.4 })
      })
    ).toEqual({
      assetId: "clip-1",
      fileName: "chorus.mp3",
      status: "ready",
      durationSeconds: 12.4,
      failureReason: null,
      playableUrl: "https://s3/get"
    });
  });

  it("shows a failed clip with the backend's reason", () => {
    expect(
      mapClip({
        fetchedClip: fetchedClip({ status: "failed", error: "too short" })
      })
    ).toMatchObject({ status: "failed", failureReason: "too short" });
  });

  it("treats an abandoned upload as failed", () => {
    expect(mapClip({ fetchedClip: { isFileOnStorage: false } })).toMatchObject({
      status: "failed"
    });
    expect(
      mapClip({ fetchedClip: fetchedClip({ status: "pending_upload" }) })
    ).toMatchObject({ status: "failed" });
  });

  it("treats a failed fetch as failed", () => {
    expect(mapClip({ hasFetchFailed: true })).toMatchObject({
      status: "failed"
    });
  });
});
