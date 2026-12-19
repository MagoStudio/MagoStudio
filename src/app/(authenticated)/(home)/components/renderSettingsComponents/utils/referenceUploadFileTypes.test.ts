import { describe, expect, it } from "vitest";

import {
  isSupportedReferenceImageFile,
  isSupportedReferenceImageOrAudioFile,
  REFERENCE_IMAGE_ACCEPTED_FILE_TYPES,
  REFERENCE_IMAGE_OR_AUDIO_ACCEPTED_FILE_TYPES
} from "./referenceUploadFileTypes";

describe("referenceUploadFileTypes", () => {
  it("keeps the image-only picker filter unchanged", () => {
    expect(REFERENCE_IMAGE_ACCEPTED_FILE_TYPES).toBe(
      "image/jpeg,image/jpg,image/png"
    );
  });

  it("widens the picker filter to the audio formats the backend takes", () => {
    for (const fileType of [
      "image/png",
      "audio/mpeg",
      "audio/wav",
      ".m4a",
      ".flac",
      ".ogg"
    ]) {
      expect(REFERENCE_IMAGE_OR_AUDIO_ACCEPTED_FILE_TYPES.split(",")).toContain(
        fileType
      );
    }
  });

  it("accepts images only on the image path", () => {
    expect(isSupportedReferenceImageFile({ type: "image/png" })).toBe(true);
    expect(isSupportedReferenceImageFile({ type: "audio/mpeg" })).toBe(false);
  });

  it("accepts images and supported audio on the combined path", () => {
    expect(
      isSupportedReferenceImageOrAudioFile({
        name: "face.jpg",
        type: "image/jpeg"
      })
    ).toBe(true);
    expect(
      isSupportedReferenceImageOrAudioFile({
        name: "chorus.mp3",
        type: "audio/mpeg"
      })
    ).toBe(true);
    expect(
      isSupportedReferenceImageOrAudioFile({
        name: "notes.txt",
        type: "text/plain"
      })
    ).toBe(false);
  });
});
