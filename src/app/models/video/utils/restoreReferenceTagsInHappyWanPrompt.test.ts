import { describe, expect, it } from "vitest";

import { convertPromptTagsToHappyWanReferenceTags } from "./convertPromptTagsToHappyWanReferenceTags";
import { restoreReferenceTagsInHappyWanPrompt } from "./restoreReferenceTagsInHappyWanPrompt";

const withAttachedReferences = {
  attachedReferenceImageCount: 12,
  attachedReferenceVideoCount: 1,
  attachedReferenceAudioClipCount: 2
};

describe("restoreReferenceTagsInHappyWanPrompt", () => {
  it("turns HappyWan's tags back into @ tags", () => {
    expect(
      restoreReferenceTagsInHappyWanPrompt({
        prompt: "Video 1 camera, Image 1 walks to Image 12 while Audio 2 plays",
        ...withAttachedReferences
      })
    ).toBe("@Video1 camera, @Image1 walks to @Image12 while @Audio2 plays");
  });

  it("leaves a word that points at no attached reference as plain text", () => {
    expect(
      restoreReferenceTagsInHappyWanPrompt({
        prompt: "Image 1 holds a poster reading Video 2 and Image 3",
        attachedReferenceImageCount: 1,
        attachedReferenceVideoCount: 0,
        attachedReferenceAudioClipCount: 0
      })
    ).toBe("@Image1 holds a poster reading Video 2 and Image 3");
  });

  it("leaves a prompt already spelled with @ tags unchanged", () => {
    expect(
      restoreReferenceTagsInHappyWanPrompt({
        prompt: "@Image1 holds a poster reading Image 2",
        ...withAttachedReferences
      })
    ).toBe("@Image1 holds a poster reading Image 2");
  });

  it("round-trips a prompt written with @ tags", () => {
    const prompt = "@Video1 as camera, @Image1 and @Image2 meet, @Audio1";

    expect(
      restoreReferenceTagsInHappyWanPrompt({
        prompt: convertPromptTagsToHappyWanReferenceTags(prompt),
        ...withAttachedReferences
      })
    ).toBe(prompt);
  });
});
