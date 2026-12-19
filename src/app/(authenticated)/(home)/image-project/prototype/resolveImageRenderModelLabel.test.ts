import { i18n } from "@config/i18n";
import { describe, expect, it } from "vitest";

import { resolveImageRenderModelLabel } from "./resolveImageRenderModelLabel";

describe("resolveImageRenderModelLabel", () => {
  it("names a text-to-image render after its image model", () => {
    expect(resolveImageRenderModelLabel("seedream_5_pro_t2i", i18n.t)).toBe(
      "Seedream 5.0 Pro"
    );
  });

  it("names an edit render after its image model", () => {
    expect(resolveImageRenderModelLabel("seedream_5_pro", i18n.t)).toBe(
      "Seedream 5.0 Pro"
    );
  });

  it("falls back to the raw model for an unknown one", () => {
    expect(resolveImageRenderModelLabel("future_model", i18n.t)).toBe(
      "future_model"
    );
  });

  it("has no label before the status arrives", () => {
    expect(resolveImageRenderModelLabel(undefined, i18n.t)).toBeUndefined();
  });
});
