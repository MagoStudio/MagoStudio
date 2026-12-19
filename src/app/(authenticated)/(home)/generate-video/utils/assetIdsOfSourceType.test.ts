import { SourceImage } from "@domains/renders/types";
import { describe, expect, it } from "vitest";

import { assetIdsOfSourceType } from "./assetIdsOfSourceType";

describe("assetIdsOfSourceType", () => {
  const sources: SourceImage[] = [
    { asset_id: "r1", type: "reference_frame" },
    { asset_id: "a", type: "first_frame" },
    { asset_id: "", type: "first_frame" },
    { asset_id: "r2", type: "reference_frame" },
    { asset_id: "b", type: "last_frame" }
  ];

  it("lists the asset ids of one role in order", () => {
    expect(assetIdsOfSourceType(sources, "reference_frame")).toEqual([
      "r1",
      "r2"
    ]);
    expect(assetIdsOfSourceType(sources, "last_frame")).toEqual(["b"]);
  });

  it("skips entries with an empty asset id", () => {
    expect(assetIdsOfSourceType(sources, "first_frame")).toEqual(["a"]);
  });

  it("returns an empty list for a role that is absent", () => {
    expect(assetIdsOfSourceType(sources, "key_frame")).toEqual([]);
  });
});
