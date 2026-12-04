import { AssetStatus } from "@schemas/asset";
import { Layer } from "@schemas/layer";
import { describe, expect, it } from "vitest";

import { resolveShotMaxFrames } from "./resolveShotMaxFrames";

const trackLasting = (
  durationFrames: number | undefined,
  renderStatus: AssetStatus = AssetStatus.FINISHED
) =>
  ({
    clips: [
      {
        asset: {
          data: { duration: durationFrames, queue_status: renderStatus }
        }
      }
    ]
  }) as unknown as Layer;

describe("resolveShotMaxFrames", () => {
  it("uses the input video's length when the Shot has one", () => {
    expect(
      resolveShotMaxFrames({
        videoTrack: trackLasting(300),
        tracks: [trackLasting(500)]
      })
    ).toBe(300);
  });

  it("uses the longest take when the Shot has no input video", () => {
    expect(
      resolveShotMaxFrames({
        videoTrack: undefined,
        tracks: [trackLasting(119), trackLasting(359), trackLasting(undefined)]
      })
    ).toBe(359);
  });

  it("gives 0 for an empty Shot", () => {
    expect(resolveShotMaxFrames({ videoTrack: undefined, tracks: [] })).toBe(0);
  });

  it("counts a take that is still generating at its requested length", () => {
    expect(
      resolveShotMaxFrames({
        videoTrack: undefined,
        tracks: [
          trackLasting(119),
          trackLasting(359, AssetStatus.INPROGRESS),
          trackLasting(239, AssetStatus.INQUEUE)
        ]
      })
    ).toBe(359);
  });

  it("ignores failed and cancelled takes, which hold no video", () => {
    expect(
      resolveShotMaxFrames({
        videoTrack: undefined,
        tracks: [
          trackLasting(119),
          trackLasting(359, AssetStatus.ERROR),
          trackLasting(239, AssetStatus.CANCELLED)
        ]
      })
    ).toBe(119);
  });

  it("gives 0 when every take failed", () => {
    expect(
      resolveShotMaxFrames({
        videoTrack: undefined,
        tracks: [trackLasting(359, AssetStatus.ERROR)]
      })
    ).toBe(0);
  });
});
