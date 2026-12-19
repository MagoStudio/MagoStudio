import { describe, expect, it } from "vitest";

import { restoreReferenceTagsInGenerateVideoPrompt } from "./restoreReferenceTagsInGenerateVideoPrompt";

describe("restoreReferenceTagsInGenerateVideoPrompt", () => {
  it("restores HappyWan's tags only for the pasted images and audio clips", () => {
    expect(
      restoreReferenceTagsInGenerateVideoPrompt({
        model: "happy_wan",
        prompt:
          "Image 1 sings Audio 1 under a sign reading Image 2 and Video 1",
        attachedSources: [
          { asset_id: "image-1", type: "reference_frame" },
          { asset_id: "audio-1", type: "reference_audio" }
        ]
      })
    ).toBe("@Image1 sings @Audio1 under a sign reading Image 2 and Video 1");
  });

  it("leaves a Seedance prompt unchanged", () => {
    expect(
      restoreReferenceTagsInGenerateVideoPrompt({
        model: "runmux_seedance_2_5",
        prompt: "Image 1 walks",
        attachedSources: [{ asset_id: "image-1", type: "reference_frame" }]
      })
    ).toBe("Image 1 walks");
  });
});
