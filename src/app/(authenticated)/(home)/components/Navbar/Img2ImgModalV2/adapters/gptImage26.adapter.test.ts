import { describe, expect, it } from "vitest";

import { GptImage26Schema } from "../schemas/gptImage26.schema";

import { gptImage26Adapter } from "./gptImage26.adapter";

const parse = (overrides: Record<string, unknown> = {}) =>
  GptImage26Schema.parse({ model: "gpt_image_2_6", ...overrides });

describe("gptImage26Adapter", () => {
  it("sends no quality, since the backend pins it", () => {
    expect(gptImage26Adapter.buildSettings(parse())).toEqual({ num_images: 1 });
  });

  it("charges a flat 190 per image, references included", () => {
    expect(gptImage26Adapter.computeCost(parse())).toBe(190);
    expect(
      gptImage26Adapter.computeCost(parse({ referenceImages: ["a", "b"] }))
    ).toBe(190);
  });
});
