import { describe, expect, it } from "vitest";

import { parseSettingsToImg2ImgForm } from "./parseSettingsToImg2ImgForm";

const baseSunburstSettings = {
  render_model: "gpt_image_2_6",
  reference_images: ["ref-1"],
  prompt: "test prompt"
};

describe("parseSettingsToImg2ImgForm", () => {
  it("restores a Sunburst render's prompt and references", () => {
    const result = parseSettingsToImg2ImgForm(baseSunburstSettings);

    expect(result.model).toBe("gpt_image_2_6");
    expect(result.prompt).toBe("test prompt");
    if (result.model !== "gpt_image_2_6") {
      throw new Error("expected gpt_image_2_6");
    }
    expect(result.referenceImages).toEqual(["ref-1"]);
  });

  it("opens a legacy GPT Image 2 render as Sunburst", () => {
    const result = parseSettingsToImg2ImgForm({
      ...baseSunburstSettings,
      render_model: "gpt_image_2",
      quality: "medium",
      mask_image_id: "mask-asset-1"
    });

    expect(result).toMatchObject({
      model: "gpt_image_2_6",
      prompt: "test prompt",
      referenceImages: ["ref-1"]
    });
    expect(result).not.toHaveProperty("quality");
    expect(result).not.toHaveProperty("maskImages");
  });

  it("merges the inputImageOverride (frameType / uploadedImageId) into the result", () => {
    const result = parseSettingsToImg2ImgForm(baseSunburstSettings, {
      frameType: "upload",
      uploadedImageId: "uploaded-1"
    });

    expect(result.frameType).toBe("upload");
    expect(result.uploadedImageId).toBe("uploaded-1");
  });
});
