import { SourceImage } from "@domains/renders/types";
import { describe, expect, it } from "vitest";

import { placeEditedFrameInReferenceImages } from "./placeEditedFrameInReferenceImages";

const referenceImage = (assetId: string): SourceImage => ({
  asset_id: assetId,
  type: "reference_frame"
});

const place = (
  sourceImages: SourceImage[],
  referenceImageBudget: number | undefined
) =>
  placeEditedFrameInReferenceImages({
    sourceImages,
    editedFrameAssetId: "edited",
    referenceImageBudget
  }).map((entry) => entry.asset_id);

describe("placeEditedFrameInReferenceImages", () => {
  it("adds the Edited Frame when there are no reference images", () => {
    expect(place([], undefined)).toEqual(["edited"]);
    expect(place([], 3)).toEqual(["edited"]);
  });

  it("adds the Edited Frame after the existing reference images while there is budget", () => {
    expect(place([referenceImage("a"), referenceImage("b")], 3)).toEqual([
      "a",
      "b",
      "edited"
    ]);
  });

  it("replaces the first reference image when the budget is used up", () => {
    expect(place([referenceImage("a"), referenceImage("b")], 2)).toEqual([
      "edited",
      "b"
    ]);
  });

  it("replaces the first reference image for a model without a budget", () => {
    expect(
      place([referenceImage("a"), referenceImage("b")], undefined)
    ).toEqual(["edited", "b"]);
  });

  it("does not attach the same Edited Frame twice", () => {
    expect(place([referenceImage("a"), referenceImage("edited")], 3)).toEqual([
      "a",
      "edited"
    ]);
  });
});
