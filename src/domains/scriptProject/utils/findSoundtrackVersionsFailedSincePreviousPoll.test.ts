import { SoundtrackVersionSchema } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { findSoundtrackVersionsFailedSincePreviousPoll } from "./findSoundtrackVersionsFailedSincePreviousPoll";

const buildSoundtrackVersion = (
  assetId: string,
  status: "pending" | "ready" | "failed"
) => SoundtrackVersionSchema.parse({ asset_id: assetId, number: 1, status });

describe("findSoundtrackVersionsFailedSincePreviousPoll", () => {
  it("finds a version that was composing and came back failed", () => {
    const failedVersions = findSoundtrackVersionsFailedSincePreviousPoll({
      previousSoundtrackVersions: [
        buildSoundtrackVersion("asset-1", "pending")
      ],
      nextSoundtrackVersions: [buildSoundtrackVersion("asset-1", "failed")]
    });

    expect(failedVersions.map((version) => version.asset_id)).toEqual([
      "asset-1"
    ]);
  });

  it("ignores a version that had already failed before the poll", () => {
    expect(
      findSoundtrackVersionsFailedSincePreviousPoll({
        previousSoundtrackVersions: [
          buildSoundtrackVersion("asset-1", "failed")
        ],
        nextSoundtrackVersions: [buildSoundtrackVersion("asset-1", "failed")]
      })
    ).toEqual([]);
  });

  it("ignores a failed version seen for the first time on page load", () => {
    expect(
      findSoundtrackVersionsFailedSincePreviousPoll({
        previousSoundtrackVersions: [],
        nextSoundtrackVersions: [buildSoundtrackVersion("asset-1", "failed")]
      })
    ).toEqual([]);
  });

  it("ignores a composing version that came back ready", () => {
    expect(
      findSoundtrackVersionsFailedSincePreviousPoll({
        previousSoundtrackVersions: [
          buildSoundtrackVersion("asset-1", "pending")
        ],
        nextSoundtrackVersions: [buildSoundtrackVersion("asset-1", "ready")]
      })
    ).toEqual([]);
  });
});
