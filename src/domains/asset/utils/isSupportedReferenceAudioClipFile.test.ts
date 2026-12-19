import { describe, expect, it } from "vitest";

import { isSupportedReferenceAudioClipFile } from "./isSupportedReferenceAudioClipFile";

describe("isSupportedReferenceAudioClipFile", () => {
  it.each([
    { name: "chorus.mp3", type: "audio/mpeg" },
    { name: "line.wav", type: "audio/wav" },
    { name: "sfx.ogg", type: "" }
  ])("accepts %o", (file) => {
    expect(isSupportedReferenceAudioClipFile(file)).toBe(true);
  });

  it.each([
    { name: "face.png", type: "image/png" },
    { name: "face.jpg", type: "image/jpeg" },
    { name: "notes.txt", type: "text/plain" }
  ])("refuses %o", (file) => {
    expect(isSupportedReferenceAudioClipFile(file)).toBe(false);
  });
});
