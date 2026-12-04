import type { Layer } from "@schemas/layer";
import { expect, it } from "vitest";

import { getTrackFrameBoundsAtFps } from "./getTrackFrameBoundsAtFps";

it("places a measured clip at its timeline offset and clips it to the Shot", () => {
  const track = {
    clips: [
      {
        data: { timeline_offset: 30 },
        asset: { data: { duration: 335, output_duration: 96, output_fps: 24 } }
      }
    ]
  } as Layer;
  expect(getTrackFrameBoundsAtFps(track, 29.97, 599)).toEqual({
    firstFrame: 30,
    endFrameExclusive: 149.88
  });
  expect(getTrackFrameBoundsAtFps(track, 29.97, 119)).toEqual({
    firstFrame: 30,
    endFrameExclusive: 120
  });
});
