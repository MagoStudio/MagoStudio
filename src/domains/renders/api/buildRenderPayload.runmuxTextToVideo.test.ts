import { RenderMode } from "@hooks/types";
import { runmuxSeedance2_5FlashModel } from "@models/video/runmuxSeedance2_5FlashModel";
import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { buildRenderPayload } from "./buildRenderPayload";

const FPS = 24;
const FIVE_SECONDS_FRAME_RANGE = [0, 5 * FPS - 1];

describe("buildRenderPayload — Generate video text-to-video render", () => {
  const body = buildRenderPayload({
    parentLayerId: "render-track-1",
    frameRange: FIVE_SECONDS_FRAME_RANGE,
    renderSettings: {
      mago_engine: VideoEngine.runmux_seedance_2_5_flash,
      prompt: "A fox runs through snow at dawn",
      resolution: "480p",
      aspect_ratio: "16:9",
      generate_audio: true,
      durationInSeconds: 5,
      fps: FPS
    },
    sources: [],
    inputTrackId: "",
    renderEngine: "magov2",
    renderMode: RenderMode.CREDITS,
    model: runmuxSeedance2_5FlashModel,
    fps: FPS
  });

  it("sends no source video and no reference image", () => {
    expect(body.sources).not.toHaveProperty("videos");
    expect(body.sources).not.toHaveProperty("images");
    expect(
      (body.sources as Record<string, unknown> | undefined)?.video
    ).toBeFalsy();
    expect(body.render_settings.magov2.image_ids).toBeUndefined();
  });

  it("sends the settings the backend's Seedance 2.5 branch requires, in credits mode", () => {
    expect(body.render_mode).toBe(RenderMode.CREDITS);
    expect(body.frame_range).toEqual(FIVE_SECONDS_FRAME_RANGE);
    expect(body.render_settings.magov2).toMatchObject({
      mago_engine: "runmux_seedance_2_5_flash",
      prompt: "A fox runs through snow at dawn",
      resolution: "480p",
      aspect_ratio: "16:9",
      generate_audio: true,
      durationInSeconds: 5,
      fps: FPS,
      frameRangeSeconds: [0, (5 * FPS - 1) / FPS]
    });
  });
});
