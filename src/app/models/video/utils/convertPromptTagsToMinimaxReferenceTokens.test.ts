import { describe, expect, it } from "vitest";

import { convertPromptTagsToMinimaxReferenceTokens } from "./convertPromptTagsToMinimaxReferenceTokens";

describe("convertPromptTagsToMinimaxReferenceTokens", () => {
  it("rewrites @Image and @video tags into MiniMax's spaced tokens", () => {
    expect(
      convertPromptTagsToMinimaxReferenceTokens(
        "Use @video1 for the camera move and put @Image2 next to @image1"
      )
    ).toBe("Use Video 1 for the camera move and put Image 2 next to Image 1");
  });

  it("leaves tokens already written in MiniMax's form alone", () => {
    expect(
      convertPromptTagsToMinimaxReferenceTokens("Image 1 walks through Video 1")
    ).toBe("Image 1 walks through Video 1");
  });
});
