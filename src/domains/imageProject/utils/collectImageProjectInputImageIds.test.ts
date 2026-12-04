import { Img2ImgSchema } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { describe, expect, it } from "vitest";

import { collectImageProjectInputImageIds } from "./collectImageProjectInputImageIds";

const parseFormValues = (formValues: Record<string, unknown>) =>
  Img2ImgSchema.parse({ model: "qwen", prompt: "Make it rain", ...formValues });

describe("collectImageProjectInputImageIds", () => {
  it("puts the image to edit before the references", () => {
    expect(
      collectImageProjectInputImageIds(
        parseFormValues({
          uploadedImageId: "image-to-edit",
          referenceImages: ["reference-1", "reference-2"]
        })
      )
    ).toEqual(["image-to-edit", "reference-1", "reference-2"]);
  });

  it("returns the references alone when there is no image to edit", () => {
    expect(
      collectImageProjectInputImageIds(
        parseFormValues({ referenceImages: ["reference-1"] })
      )
    ).toEqual(["reference-1"]);
  });

  it("returns nothing for a prompt alone", () => {
    expect(collectImageProjectInputImageIds(parseFormValues({}))).toEqual([]);
  });
});
