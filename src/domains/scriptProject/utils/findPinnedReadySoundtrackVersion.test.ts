import { ProjectSoundtrackSchema } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { findPinnedReadySoundtrackVersion } from "./findPinnedReadySoundtrackVersion";

const soundtrackPinning = (
  pinnedAssetId: string | null,
  pinnedStatus: string
) =>
  ProjectSoundtrackSchema.parse({
    pinned_asset_id: pinnedAssetId,
    gain_db: -14,
    gain_db_min: -30,
    gain_db_max: 0,
    min_duration_s: 3,
    max_duration_s: 600,
    max_prompt_chars: 2000,
    credits: 1,
    versions: [
      { asset_id: "asset-1", number: 1, status: "ready" },
      { asset_id: "asset-2", number: 2, status: pinnedStatus }
    ]
  });

describe("findPinnedReadySoundtrackVersion", () => {
  it("returns the pinned version once it is ready", () => {
    expect(
      findPinnedReadySoundtrackVersion(soundtrackPinning("asset-2", "ready"))
        ?.number
    ).toBe(2);
  });

  it("returns nothing when the pinned version is not ready", () => {
    expect(
      findPinnedReadySoundtrackVersion(soundtrackPinning("asset-2", "pending"))
    ).toBeNull();
  });

  it("returns nothing when no soundtrack is in use", () => {
    expect(
      findPinnedReadySoundtrackVersion(soundtrackPinning(null, "ready"))
    ).toBeNull();
  });

  it("returns nothing before the state has loaded", () => {
    expect(findPinnedReadySoundtrackVersion(undefined)).toBeNull();
  });
});
