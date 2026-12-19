import { describe, expect, it } from "vitest";

import { resolveReferenceAudioClipUpload } from "./resolveReferenceAudioClipUpload";

describe("resolveReferenceAudioClipUpload", () => {
  it.each([
    [{ name: "chorus.mp3", type: "audio/mpeg" }, "audio/mpeg", "mp3"],
    [{ name: "chorus.mp3", type: "audio/mp3" }, "audio/mpeg", "mp3"],
    [{ name: "line.wav", type: "audio/x-wav" }, "audio/x-wav", "wav"],
    [{ name: "line.m4a", type: "audio/x-m4a" }, "audio/mp4", "m4a"],
    [{ name: "beat.flac", type: "audio/flac" }, "audio/flac", "flac"],
    [{ name: "sfx.ogg", type: "" }, "audio/ogg", "ogg"]
  ])(
    "maps %o to %s / %s",
    (file, expectedContentType, expectedFileExtension) => {
      expect(resolveReferenceAudioClipUpload(file)).toEqual({
        contentType: expectedContentType,
        fileExtension: expectedFileExtension
      });
    }
  );

  it("rejects a file that is not supported audio", () => {
    expect(
      resolveReferenceAudioClipUpload({ name: "face.png", type: "image/png" })
    ).toBeUndefined();
    expect(
      resolveReferenceAudioClipUpload({ name: "clip.aac", type: "audio/aac" })
    ).toBeUndefined();
  });
});
