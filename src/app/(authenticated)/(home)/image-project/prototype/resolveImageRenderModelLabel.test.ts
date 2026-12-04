import { describe, expect, it } from "vitest";

import { resolveImageRenderModelLabel } from "./resolveImageRenderModelLabel";

describe("resolveImageRenderModelLabel", () => {
  it("names a text-to-image render after its image model", () => {
    expect(resolveImageRenderModelLabel("seedream_5_pro_t2i")).toBe(
      "Seedream 5.0 Pro"
    );
  });

  it("names an edit render after its image model", () => {
    expect(resolveImageRenderModelLabel("seedream_5_pro")).toBe(
      "Seedream 5.0 Pro"
    );
  });

  it("falls back to the raw model for an unknown one", () => {
    expect(resolveImageRenderModelLabel("future_model")).toBe("future_model");
  });

  it("has no label before the status arrives", () => {
    expect(resolveImageRenderModelLabel(undefined)).toBeUndefined();
  });
});
