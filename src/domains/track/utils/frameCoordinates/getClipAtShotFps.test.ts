import type { Clip } from "@schemas/clip";
import { expect, it } from "vitest";

import { getClipAtShotFps } from "./getClipAtShotFps";

it.each([
  [124, 24, 30, 155],
  [121, 24, 30, 152],
  [124, 24, 24, 124],
  [240, 60, 24, 96],
  [100, 29.97, 29.97, 100]
])(
  "maps %i output frames at %f fps onto a %f fps Shot",
  (frameCount, fps, shotFps, expected) => {
    const clip = {
      data: { timeline_offset: 8 },
      asset: { data: { fps, total_frames: frameCount } }
    } as Clip;
    const result = getClipAtShotFps({ clip, shotFps });
    expect(result.data).toMatchObject({
      timeline_offset: 8,
      duration: expected - 1
    });
    expect(result.asset.data).toMatchObject({
      output_duration: frameCount,
      output_fps: fps
    });
    expect(getClipAtShotFps({ clip: result, shotFps })).toEqual(result);
  }
);

it("keeps the existing range while native timing is unavailable", () => {
  const clip = {
    data: { duration: 119 },
    asset: { data: { fps: 0, total_frames: 0 } }
  } as Clip;
  const result = getClipAtShotFps({ clip, shotFps: 30 });
  expect(result.data.duration).toBe(119);
  expect(result.asset.data.fps).toBe(30);
});
