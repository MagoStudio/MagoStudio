import { describe, expect, it } from "vitest";

import { FetchedReferenceAudioClip } from "../api/getReferenceAudioClip";

import { shouldPollReferenceAudioClip } from "./shouldPollReferenceAudioClip";

const clipWithStatus = (
  status: "pending_upload" | "processing" | "ready" | "failed"
): FetchedReferenceAudioClip => ({
  isFileOnStorage: true,
  playableUrl: "https://s3/get",
  asset: { id: "clip-1", name: "chorus.mp3", type: "AUDIO", data: { status } }
});

describe("shouldPollReferenceAudioClip", () => {
  it("polls while this tab is uploading the clip", () => {
    expect(
      shouldPollReferenceAudioClip({
        fetchedClip: { isFileOnStorage: false },
        isUploadInProgress: true
      })
    ).toBe(true);
  });

  it("polls while the backend prepares the clip", () => {
    expect(
      shouldPollReferenceAudioClip({
        fetchedClip: clipWithStatus("processing"),
        isUploadInProgress: false
      })
    ).toBe(true);
  });

  it.each(["ready", "failed", "pending_upload"] as const)(
    "stops polling a %s clip",
    (status) => {
      expect(
        shouldPollReferenceAudioClip({
          fetchedClip: clipWithStatus(status),
          isUploadInProgress: false
        })
      ).toBe(false);
    }
  );

  it("stops polling an abandoned upload that never reached storage", () => {
    expect(
      shouldPollReferenceAudioClip({
        fetchedClip: { isFileOnStorage: false },
        isUploadInProgress: false
      })
    ).toBe(false);
  });
});
