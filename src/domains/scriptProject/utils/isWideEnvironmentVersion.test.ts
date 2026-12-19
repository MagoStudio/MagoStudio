import { SheetImage } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { isWideEnvironmentVersion } from "./isWideEnvironmentVersion";

const sheetImage = ({
  size = null,
  renderSpec = null
}: {
  size?: number[] | null;
  renderSpec?: Record<string, unknown> | null;
}): SheetImage => ({
  asset_id: "asset-1",
  clip_id: "clip-1",
  status: "success",
  source: "render",
  url: null,
  thumbnail_url: null,
  has_description: false,
  size,
  render_spec: renderSpec
});

describe("isWideEnvironmentVersion", () => {
  it.each([
    {
      case: "the current wide band, 2048×836",
      image: sheetImage({ size: [2048, 836] }),
      expected: true
    },
    {
      case: "an older wide band, 2048×614",
      image: sheetImage({ size: [2048, 614] }),
      expected: true
    },
    {
      case: "a wide render still in progress, with no size yet",
      image: sheetImage({ renderSpec: { environment_reference: "wide" } }),
      expected: true
    },
    {
      case: "a plate render still in progress",
      image: sheetImage({ renderSpec: { render_model: "seedream_5_pro_t2i" } }),
      expected: false
    },
    {
      case: "a 16:9 plate",
      image: sheetImage({ size: [1920, 1080] }),
      expected: false
    },
    {
      case: "a portrait plate",
      image: sheetImage({ size: [1080, 1920] }),
      expected: false
    },
    {
      case: "an upload with no recorded size",
      image: sheetImage({}),
      expected: false
    },
    {
      case: "an image with a zero height",
      image: sheetImage({ size: [2048, 0] }),
      expected: false
    }
  ])("$case", ({ image, expected }) => {
    expect(isWideEnvironmentVersion(image)).toBe(expected);
  });
});
