import { describe, expect, it } from "vitest";

import { convertPromptTagsToHappyWanReferenceTags } from "./convertPromptTagsToHappyWanReferenceTags";

describe("convertPromptTagsToHappyWanReferenceTags", () => {
  it("spells image, video and audio tags with a space and no @", () => {
    expect(
      convertPromptTagsToHappyWanReferenceTags(
        "@Video1 camera, @Image1 walks to @image12 while @Audio2 plays"
      )
    ).toBe("Video 1 camera, Image 1 walks to Image 12 while Audio 2 plays");
  });

  it("leaves a prompt without tags unchanged", () => {
    expect(
      convertPromptTagsToHappyWanReferenceTags("A cat on a red sofa")
    ).toBe("A cat on a red sofa");
  });

  it("leaves an @ word that is not a tag unchanged", () => {
    expect(
      convertPromptTagsToHappyWanReferenceTags("@Imagery of @video_1")
    ).toBe("@Imagery of @video_1");
  });
});
