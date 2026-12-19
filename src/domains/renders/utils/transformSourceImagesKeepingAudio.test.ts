import { describe, expect, it } from "vitest";

import { RenderSource } from "../types";

import { transformSourceImagesKeepingAudio } from "./transformSourceImagesKeepingAudio";

describe("transformSourceImagesKeepingAudio", () => {
  it("transforms the image sources and keeps the audio sources in order", () => {
    const sources: RenderSource[] = [
      { asset_id: "clip-1", type: "reference_audio" },
      { asset_id: "image-1", type: "key_frame", index: 0 },
      { asset_id: "clip-2", type: "reference_audio" }
    ];

    expect(
      transformSourceImagesKeepingAudio(sources, (sourceImages) =>
        sourceImages.map((sourceImage) => ({
          asset_id: sourceImage.asset_id,
          type: "reference_frame" as const
        }))
      )
    ).toEqual([
      { asset_id: "image-1", type: "reference_frame" },
      { asset_id: "clip-1", type: "reference_audio" },
      { asset_id: "clip-2", type: "reference_audio" }
    ]);
  });
});
