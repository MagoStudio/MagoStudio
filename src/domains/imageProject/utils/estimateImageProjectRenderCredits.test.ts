import { Img2ImgSchema } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { describe, expect, it } from "vitest";

import { estimateImageProjectRenderCredits } from "./estimateImageProjectRenderCredits";

const OUTPUT_SIZE: [number, number] = [1280, 720];

const parseFormValues = (formValues: Record<string, unknown>) =>
  Img2ImgSchema.parse({ prompt: "A desert road", ...formValues });

describe("estimateImageProjectRenderCredits", () => {
  it("prices a prompt alone at the text-to-image rate", () => {
    expect(
      estimateImageProjectRenderCredits(
        parseFormValues({ model: "seedream_5_pro" }),
        OUTPUT_SIZE
      )
    ).toBe(60);
  });

  it("prices a render with an input image at the edit model's rate", () => {
    expect(
      estimateImageProjectRenderCredits(
        parseFormValues({
          model: "seedream_5_pro",
          uploadedImageId: "image-to-edit"
        }),
        OUTPUT_SIZE
      )
    ).toBe(120);
  });

  it("counts a reference alone as an input image", () => {
    expect(
      estimateImageProjectRenderCredits(
        parseFormValues({
          model: "nanobanana_pro",
          referenceImages: ["reference-1"]
        }),
        OUTPUT_SIZE
      )
    ).toBe(170);
  });

  it("has no price for a prompt alone on a model that needs an image", () => {
    expect(
      estimateImageProjectRenderCredits(
        parseFormValues({ model: "qwen" }),
        OUTPUT_SIZE
      )
    ).toBeUndefined();
  });
});
