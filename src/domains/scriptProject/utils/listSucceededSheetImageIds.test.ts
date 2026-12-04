import { describe, expect, it } from "vitest";

import { listSucceededSheetImageIds } from "./listSucceededSheetImageIds";

describe("listSucceededSheetImageIds", () => {
  it("lists every asset's succeeded versions, leaving out ones still rendering or failed", () => {
    expect(
      listSucceededSheetImageIds([
        {
          images: [
            { asset_id: "hero-v2", status: "success" },
            { asset_id: "hero-v3", status: "pending" }
          ]
        },
        {
          images: [
            { asset_id: "castle-v1", status: "failed" },
            { asset_id: "castle-v2", status: "success" }
          ]
        }
      ] as Parameters<typeof listSucceededSheetImageIds>[0])
    ).toEqual(["hero-v2", "castle-v2"]);
  });

  it("returns nothing when no asset has a version yet", () => {
    expect(listSucceededSheetImageIds([{ images: [] }])).toEqual([]);
  });
});
