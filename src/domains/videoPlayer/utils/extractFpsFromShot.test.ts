import { LayerType } from "@schemas/layer";
import { createAsset } from "@tests/factories/asset";
import { createClip } from "@tests/factories/clip";
import { createLayer } from "@tests/factories/layer";
import { createShot } from "@tests/factories/shot";
import { describe, expect, it } from "vitest";

import { extractFpsFromShot } from "./extractFpsFromShot";

const videoTrack = (fps: number, createdAt: string, type = LayerType.IMAGE) =>
  createLayer({
    type,
    created_at: new Date(createdAt),
    clips: [createClip({ asset: createAsset({ data: { fps } }) })]
  });

describe("extractFpsFromShot", () => {
  it("reads the newest Image Track even when an older upload appears first", () => {
    const shot = createShot({
      layers: [
        videoTrack(60, "2026-01-01"),
        videoTrack(30, "2026-01-02"),
        videoTrack(24, "2026-01-03", LayerType.RENDER)
      ]
    });
    expect(extractFpsFromShot(shot)).toBe(30);
  });

  it("reads the first Track when the Shot contains only renders", () => {
    expect(
      extractFpsFromShot(
        createShot({
          layers: [videoTrack(25, "2026-01-01", LayerType.RENDER)]
        })
      )
    ).toBe(25);
  });

  it("returns null for a missing or empty Shot", () => {
    expect(extractFpsFromShot(null)).toBeNull();
    expect(extractFpsFromShot(createShot({ layers: [] }))).toBeNull();
  });

  it.each([0, -30])("rejects an invalid FPS of %i", (fps) => {
    expect(
      extractFpsFromShot(
        createShot({ layers: [videoTrack(fps, "2026-01-01")] })
      )
    ).toBeNull();
  });
});
