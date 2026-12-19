import { describe, expect, it } from "vitest";

import {
  appendAudioTagsToPrompt,
  removeClipFromAudioTags
} from "./appendAudioTagsToPrompt";
import { getAudioTagSlots } from "./getAudioTagSlots";

describe("getAudioTagSlots", () => {
  it("reads every @AudioN slot, case-insensitively", () => {
    expect(getAudioTagSlots("dance @Audio1 then @audio2 @Image1")).toEqual(
      new Set(["1", "2"])
    );
  });

  it("ignores a longer word that starts with a tag", () => {
    expect(getAudioTagSlots("@Audio1x")).toEqual(new Set());
  });
});

describe("appendAudioTagsToPrompt", () => {
  it("appends @Audio1 for the first clip", () => {
    expect(
      appendAudioTagsToPrompt(["clip-1"], "a singer on stage @Image1")
    ).toBe("a singer on stage @Image1 @Audio1");
  });

  it("appends only the slots not yet tagged", () => {
    expect(
      appendAudioTagsToPrompt(["clip-1", "clip-2"], "dance to @Audio1")
    ).toBe("dance to @Audio1 @Audio2");
  });

  it("returns undefined when every clip is already tagged", () => {
    expect(appendAudioTagsToPrompt(["clip-1"], "@audio1 beat")).toBeUndefined();
  });

  it("tags an empty prompt", () => {
    expect(appendAudioTagsToPrompt(["clip-1"], "")).toBe("@Audio1");
  });
});

describe("removeClipFromAudioTags", () => {
  it("removes repeated tags and shifts later clips without touching other tags", () => {
    expect(
      removeClipFromAudioTags(
        ["a", "b", "c"],
        "b",
        "Play @Audio1 @Audio2 @audio3.\nThen @audio2 @Image1 @Audio2x @Audio10"
      )
    ).toBe("Play @Audio1 @Audio2.\nThen @Image1 @Audio2x @Audio10");
  });

  it("keeps the surviving clip attached to its original references", () => {
    expect(
      removeClipFromAudioTags(
        ["a", "b"],
        "a",
        "@Audio1 sing to @Audio2 and @audio2"
      )
    ).toBe("sing to @Audio1 and @Audio1");
    expect(removeClipFromAudioTags(["a"], "a", "Dance @Audio1")).toBe("Dance");
  });
});
