import type { Asset } from "@schemas/asset";
import type { Layer } from "@schemas/layer";
import { describe, expect, it } from "vitest";

import { getTrackFrameCountAtFps } from "./getTrackFrameCountAtFps";

const trackWith = (data: Asset["data"]) =>
  ({ clips: [{ asset: { data } }] }) as Layer;

describe("getTrackFrameCountAtFps", () => {
  it("retains fractional timeline frames from the measured frame count and rate", () => {
    const track = trackWith({
      duration: 419,
      fps: 30,
      output_duration: 330,
      output_fps: 24
    });
    expect(getTrackFrameCountAtFps(track, 30)).toBe(412.5);
    expect(getTrackFrameCountAtFps(track, 24)).toBe(330);
  });

  it("fills the same five seconds when a 24 fps render plays in a 25 fps project", () => {
    const track = trackWith({
      duration: 124,
      fps: 25,
      output_duration: 120,
      output_fps: 24
    });
    expect(getTrackFrameCountAtFps(track, 25)).toBe(125);
  });

  it("uses the asset FPS when the measured count has no output FPS", () => {
    expect(
      getTrackFrameCountAtFps(
        trackWith({ duration: 419, fps: 24, output_duration: 240 }),
        30
      )
    ).toBe(300);
  });

  it("falls back to the nominal timeline length when the measured count has no usable rate", () => {
    expect(
      getTrackFrameCountAtFps(
        trackWith({ duration: 299, output_duration: 600 }),
        30
      )
    ).toBe(300);
    expect(
      getTrackFrameCountAtFps(
        trackWith({ output_duration: 600, output_fps: 0 }),
        30
      )
    ).toBe(0);
  });

  it("converts an upload's inclusive last frame using the upload FPS", () => {
    expect(
      getTrackFrameCountAtFps(trackWith({ duration: 833, fps: 60 }), 30)
    ).toBe(417);
  });
});
