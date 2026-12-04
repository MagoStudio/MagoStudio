import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { restorePromptTagsInAdaptedPrompt } from "./restorePromptTagsInAdaptedPrompt";

describe("restorePromptTagsInAdaptedPrompt", () => {
  it("turns MiniMax's Image N and Video N back into the editor's @ tags", () => {
    expect(
      restorePromptTagsInAdaptedPrompt({
        engine: VideoEngine.minimax_h3_max,
        adaptedPrompt: "Image 1 walks through Video 1 next to Image 2"
      })
    ).toBe("@Image1 walks through @Video1 next to @Image2");
  });

  it("leaves a Seedance prompt, already in @ tags, alone", () => {
    expect(
      restorePromptTagsInAdaptedPrompt({
        engine: VideoEngine.runmux_seedance_2_5_flash,
        adaptedPrompt: "Use @Image1 for appearance and @Video1 for motion"
      })
    ).toBe("Use @Image1 for appearance and @Video1 for motion");
  });
});
