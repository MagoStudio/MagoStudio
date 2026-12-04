import { describe, expect, it } from "vitest";

import { buildImageProjectOutputSize } from "./buildImageProjectOutputSize";

describe("buildImageProjectOutputSize", () => {
  it("keeps the size of the image to edit on Auto", () => {
    expect(
      buildImageProjectOutputSize({
        aspectRatio: "auto",
        imageToEditSize: [1200, 800]
      })
    ).toEqual([1200, 800]);
  });

  it("falls back to 9:16 on Auto when there is no image to edit", () => {
    expect(
      buildImageProjectOutputSize({
        aspectRatio: "auto",
        imageToEditSize: undefined
      })
    ).toEqual(
      buildImageProjectOutputSize({
        aspectRatio: "9:16",
        imageToEditSize: undefined
      })
    );
  });

  it("overrides the image to edit with a chosen ratio", () => {
    const [width, height] = buildImageProjectOutputSize({
      aspectRatio: "16:9",
      imageToEditSize: [800, 1200]
    });

    expect(width / height).toBeCloseTo(16 / 9, 1);
  });

  it("renders a chosen ratio at about one megapixel", () => {
    const [width, height] = buildImageProjectOutputSize({
      aspectRatio: "1:1",
      imageToEditSize: undefined
    });

    expect([width, height]).toEqual([1024, 1024]);
  });
});
