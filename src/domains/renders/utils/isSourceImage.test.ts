import { describe, expect, it } from "vitest";

import { RenderSource } from "../types";

import { isSourceAudio } from "./isSourceAudio";
import { isSourceImage } from "./isSourceImage";

const referenceImage: RenderSource = {
  asset_id: "image-1",
  type: "reference_frame"
};
const keyFrame: RenderSource = {
  asset_id: "image-2",
  type: "key_frame",
  index: 3
};
const referenceAudio: RenderSource = {
  asset_id: "clip-1",
  type: "reference_audio"
};

describe("isSourceImage / isSourceAudio", () => {
  it("tells image sources from audio sources", () => {
    expect(
      [referenceImage, keyFrame, referenceAudio].filter(isSourceImage)
    ).toEqual([referenceImage, keyFrame]);
    expect(
      [referenceImage, keyFrame, referenceAudio].filter(isSourceAudio)
    ).toEqual([referenceAudio]);
  });
});
