import { CutShot } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { findShotRenderFailureReason } from "./findShotRenderFailureReason";

const FACE_REJECTION =
  "Seedance rejected a reference image: The request failed because the input image 'content[2]' may contain real person.";

const version = (
  assetId: string,
  status: string,
  rejectedReason: string | null = null,
  ready = false
): CutShot["versions"][number] => ({
  layer_id: `layer-${assetId}`,
  asset_id: assetId,
  name: assetId,
  ready,
  status,
  url: null,
  poster_url: null,
  upscale_of: null,
  rejected_reason: rejectedReason
});

const cutShot = (versions: CutShot["versions"]): CutShot =>
  ({
    timeline_id: "timeline-1",
    shot_index: 0,
    sequence_id: 1,
    versions
  }) as CutShot;

describe("findShotRenderFailureReason", () => {
  it("gives the reason of a failed version", () => {
    expect(
      findShotRenderFailureReason(
        cutShot([version("v1", "error", FACE_REJECTION)])
      )
    ).toBe(FACE_REJECTION);
  });

  it("gives nothing for a failed version without a reason", () => {
    expect(
      findShotRenderFailureReason(cutShot([version("v1", "error")]))
    ).toBeNull();
  });

  it("gives nothing for a finished version", () => {
    expect(
      findShotRenderFailureReason(
        cutShot([version("v1", "finished", null, true)])
      )
    ).toBeNull();
  });

  it("gives nothing once another version is usable, as the Shot no longer reads as failed", () => {
    expect(
      findShotRenderFailureReason(
        cutShot([
          version("v1", "error", FACE_REJECTION),
          version("v2", "finished", null, true)
        ])
      )
    ).toBeNull();
  });

  it("gives the newest failed version's reason", () => {
    expect(
      findShotRenderFailureReason(
        cutShot([
          version("v1", "error", "Runmux task timed out"),
          version("v2", "cancelled", FACE_REJECTION)
        ])
      )
    ).toBe(FACE_REJECTION);
  });

  it("gives nothing for a blank reason", () => {
    expect(
      findShotRenderFailureReason(cutShot([version("v1", "error", "  ")]))
    ).toBeNull();
  });

  it("gives nothing without a cut Shot", () => {
    expect(findShotRenderFailureReason(undefined)).toBeNull();
  });
});
