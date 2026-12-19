import { Layer } from "@schemas/layer";
import { describe, expect, it } from "vitest";

import { getInputVideoFps } from "./getInputVideoFps";

const makeTrack = (data: Record<string, unknown> | undefined): Layer =>
  ({
    id: "track",
    name: "input",
    clips: [{ id: "clip", asset_id: "asset", asset: { id: "asset", data } }]
  }) as unknown as Layer;

describe("getInputVideoFps", () => {
  it("returns undefined without a source track", () => {
    expect(getInputVideoFps(undefined)).toBeUndefined();
  });

  it("reads the source asset's own fps", () => {
    expect(getInputVideoFps(makeTrack({ fps: 60, output_fps: 24 }))).toBe(60);
  });

  it("falls back to output_fps when fps is missing", () => {
    expect(getInputVideoFps(makeTrack({ output_fps: 50 }))).toBe(50);
  });

  it("falls back to output_fps when fps is not positive", () => {
    expect(getInputVideoFps(makeTrack({ fps: 0, output_fps: 30 }))).toBe(30);
  });

  it("returns undefined while neither frame rate is recorded", () => {
    expect(getInputVideoFps(makeTrack({ width: 1280 }))).toBeUndefined();
  });
});
