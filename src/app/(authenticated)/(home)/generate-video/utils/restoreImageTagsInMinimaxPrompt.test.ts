import { describe, expect, it } from "vitest";

import { restoreImageTagsInMinimaxPrompt } from "./restoreImageTagsInMinimaxPrompt";

describe("restoreImageTagsInMinimaxPrompt", () => {
  it("turns the backend's Image N wording back into @ImageN tags for MiniMax", () => {
    expect(
      restoreImageTagsInMinimaxPrompt({
        model: "minimax_h3_max",
        prompt: "Image 1 and Image 2 dance, @Image3 watches"
      })
    ).toBe("@Image1 and @Image2 dance, @Image3 watches");
  });

  it("leaves other models' prompts untouched", () => {
    expect(
      restoreImageTagsInMinimaxPrompt({
        model: "runmux_seedance_2_5",
        prompt: "Image 1 dances"
      })
    ).toBe("Image 1 dances");
  });
});
