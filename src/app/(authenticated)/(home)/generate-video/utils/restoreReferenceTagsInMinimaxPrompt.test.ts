import { describe, expect, it } from "vitest";

import { restoreReferenceTagsInMinimaxPrompt } from "./restoreReferenceTagsInMinimaxPrompt";

describe("restoreReferenceTagsInMinimaxPrompt", () => {
  it("turns the backend's Image N wording back into @ImageN tags for MiniMax", () => {
    expect(
      restoreReferenceTagsInMinimaxPrompt({
        model: "minimax_h3_max",
        prompt: "Image 1 and Image 2 dance, @Image3 watches"
      })
    ).toBe("@Image1 and @Image2 dance, @Image3 watches");
  });

  it("turns the backend's Audio N wording back into @AudioN tags for MiniMax", () => {
    expect(
      restoreReferenceTagsInMinimaxPrompt({
        model: "minimax_h3_max",
        prompt: "Image 1 sings Audio 1, then @Audio2"
      })
    ).toBe("@Image1 sings @Audio1, then @Audio2");
  });

  it("leaves other models' prompts untouched", () => {
    expect(
      restoreReferenceTagsInMinimaxPrompt({
        model: "runmux_seedance_2_5",
        prompt: "Image 1 dances to Audio 1"
      })
    ).toBe("Image 1 dances to Audio 1");
  });
});
