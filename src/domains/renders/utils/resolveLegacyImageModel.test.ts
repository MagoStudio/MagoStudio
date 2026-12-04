import { describe, expect, it } from "vitest";

import {
  resolveLegacyImageModel,
  withLegacyImageModelResolved
} from "./resolveLegacyImageModel";

describe("resolveLegacyImageModel", () => {
  it.each([
    ["gpt_image_2", "gpt_image_2_6"],
    ["gpt_image_2_t2i", "gpt_image_2_6_t2i"],
    ["gpt_image_2_6", "gpt_image_2_6"],
    ["gpt_image_2_6_t2i", "gpt_image_2_6_t2i"],
    ["seedream_5_pro", "seedream_5_pro"],
    ["nanobanana_2_t2i", "nanobanana_2_t2i"]
  ])("reads %s as %s", (stored, expected) => {
    expect(resolveLegacyImageModel(stored)).toBe(expected);
  });

  it("passes non-strings through", () => {
    expect(resolveLegacyImageModel(undefined)).toBeUndefined();
    expect(resolveLegacyImageModel(null)).toBeNull();
  });
});

describe("withLegacyImageModelResolved", () => {
  it("rewrites the model field and keeps the rest", () => {
    expect(
      withLegacyImageModelResolved({ model: "gpt_image_2", prompt: "p" })
    ).toEqual({ model: "gpt_image_2_6", prompt: "p" });
  });

  it("leaves values without a model untouched", () => {
    expect(withLegacyImageModelResolved(null)).toBeNull();
    expect(withLegacyImageModelResolved("x")).toBe("x");
    expect(withLegacyImageModelResolved({ prompt: "p" })).toEqual({
      prompt: "p"
    });
  });
});
