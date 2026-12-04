import { describe, expect, it } from "vitest";

import { isSheetImageNewRender } from "./isSheetImageNewRender";

const noViewedSheetImageIds = new Set<string>();

describe("isSheetImageNewRender", () => {
  it("is new when a render succeeded and the user has not viewed it", () => {
    expect(
      isSheetImageNewRender(
        { asset_id: "hero-v3", source: "render", status: "success" },
        noViewedSheetImageIds
      )
    ).toBe(true);
  });

  it("is not new once the user has viewed it", () => {
    expect(
      isSheetImageNewRender(
        { asset_id: "hero-v3", source: "render", status: "success" },
        new Set(["hero-v3"])
      )
    ).toBe(false);
  });

  it("is not new while it is still rendering or after it failed", () => {
    expect(
      isSheetImageNewRender(
        { asset_id: "hero-v3", source: "render", status: "pending" },
        noViewedSheetImageIds
      )
    ).toBe(false);
    expect(
      isSheetImageNewRender(
        { asset_id: "hero-v3", source: "render", status: "failed" },
        noViewedSheetImageIds
      )
    ).toBe(false);
  });

  it("never tags an image the user uploaded", () => {
    expect(
      isSheetImageNewRender(
        { asset_id: "hero-upload", source: "upload", status: "success" },
        noViewedSheetImageIds
      )
    ).toBe(false);
  });
});
