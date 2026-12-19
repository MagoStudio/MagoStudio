import { describe, expect, it } from "vitest";

import { findReferenceImageTagErrorInPrompt } from "./findReferenceImageTagErrorInPrompt";

describe("findReferenceImageTagErrorInPrompt", () => {
  it("accepts a text-only prompt with no reference image", () => {
    expect(
      findReferenceImageTagErrorInPrompt({
        prompt: "A fox runs through snow at dawn",
        referenceImageAssetIds: [],
        maxReferenceImageCount: 9
      })
    ).toBeNull();
  });

  it("refuses an @ImageN tag in a text-only prompt, which the backend rejects", () => {
    expect(
      findReferenceImageTagErrorInPrompt({
        prompt: "A fox like @Image1 runs through snow",
        referenceImageAssetIds: [],
        maxReferenceImageCount: 9
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_images.tag_without_image",
      translationValues: { slot: "1" }
    });
  });

  it("refuses a tag past the last uploaded image", () => {
    expect(
      findReferenceImageTagErrorInPrompt({
        prompt: "@Image1 meets @image2",
        referenceImageAssetIds: ["asset-1"],
        maxReferenceImageCount: 9
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_images.tag_without_image",
      translationValues: { slot: "2" }
    });
  });

  it("refuses an uploaded image the prompt never tags", () => {
    expect(
      findReferenceImageTagErrorInPrompt({
        prompt: "@Image1 in the snow",
        referenceImageAssetIds: ["asset-1", "asset-2"],
        maxReferenceImageCount: 9
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_images.image_without_tag",
      translationValues: { slot: 2 }
    });
  });

  it("accepts a prompt that tags every uploaded image", () => {
    expect(
      findReferenceImageTagErrorInPrompt({
        prompt: "@Image1 meets @Image2",
        referenceImageAssetIds: ["asset-1", "asset-2"],
        maxReferenceImageCount: 9
      })
    ).toBeNull();
  });
  it.each(["10", "0", "01"])(
    "rejects the complete unsupported tag @Image%s",
    (slot) => {
      expect(
        findReferenceImageTagErrorInPrompt({
          prompt: `@IMAGE${slot}`,
          referenceImageAssetIds: ["asset-1"],
          maxReferenceImageCount: 9
        })
      ).toEqual({
        translationKey: "generate_video_page.reference_images.tag_out_of_range",
        translationValues: { maxReferenceImageCount: 9, slot }
      });
    }
  );

  it("accepts @Image10 when the model takes 50 images", () => {
    expect(
      findReferenceImageTagErrorInPrompt({
        prompt: Array.from(
          { length: 10 },
          (_, index) => `@Image${index + 1}`
        ).join(" "),
        referenceImageAssetIds: Array.from(
          { length: 10 },
          (_, index) => `asset-${index + 1}`
        ),
        maxReferenceImageCount: 50
      })
    ).toBeNull();
  });
});
