import { RenderSource, SourceImage } from "@domains/renders/types";
import { selectGenerateVideoSourcesForModel } from "@home/generate-video/utils/selectGenerateVideoSourcesForModel";
import { RenderMode } from "@hooks/types";
import { minimaxH3MaxModel } from "@models/video/minimaxH3MaxModel";
import { runmuxSeedance2_5Fl2vModel } from "@models/video/runmuxSeedance2_5Fl2vModel";
import { runmuxSeedance2_5FlashModel } from "@models/video/runmuxSeedance2_5FlashModel";
import { runmuxSeedance2_5Model } from "@models/video/runmuxSeedance2_5Model";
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

describe("buildRenderPayload — first/last-frame render", () => {
  const buildBody = (sources: SourceImage[]) =>
    buildRenderPayload({
      parentLayerId: "render-track-1",
      frameRange: [0, 4 * FPS - 1],
      renderSettings: {
        mago_engine: VideoEngine.runmux_seedance_2_5_fl2v,
        prompt: "The ball rolls from left to right",
        resolution: "720p",
        aspect_ratio: "16:9",
        generate_audio: true,
        durationInSeconds: 4,
        fps: FPS
      },
      sources: selectGenerateVideoSourcesForModel(
        sources,
        "runmux_seedance_2_5_fl2v"
      ),
      inputTrackId: "",
      renderEngine: "magov2",
      renderMode: RenderMode.CREDITS,
      model: runmuxSeedance2_5Fl2vModel,
      fps: FPS
    });

  it("sends the engine, settings and only the first and last frame, without an aspect ratio, reference images or source video", () => {
    const body = buildBody([
      { asset_id: "reference-1", type: "reference_frame" },
      { asset_id: "frame-b", type: "last_frame" },
      { asset_id: "frame-a", type: "first_frame" }
    ]);

    expect(body.render_mode).toBe(RenderMode.CREDITS);
    expect(body.render_settings.magov2).toMatchObject({
      mago_engine: "runmux_seedance_2_5_fl2v",
      prompt: "The ball rolls from left to right",
      resolution: "720p",
      generate_audio: true,
      durationInSeconds: 4,
      fps: FPS
    });
    expect(body.render_settings.magov2).not.toHaveProperty("aspect_ratio");
    expect(body.render_settings.magov2.image_ids).toBeUndefined();
    expect(body.sources).toEqual({
      images: [
        { asset_id: "frame-a", type: "first_frame" },
        { asset_id: "frame-b", type: "last_frame" }
      ]
    });
  });

  it("sends a first frame alone as image-to-video", () => {
    expect(
      buildBody([{ asset_id: "frame-a", type: "first_frame" }]).sources
    ).toEqual({ images: [{ asset_id: "frame-a", type: "first_frame" }] });
  });
});

describe("buildRenderPayload — Generate video reference audio", () => {
  const referenceImage = {
    asset_id: "image-1",
    type: "reference_frame" as const
  };
  const firstClip = { asset_id: "clip-1", type: "reference_audio" as const };
  const secondClip = { asset_id: "clip-2", type: "reference_audio" as const };

  const buildSeedanceBody = (sources: RenderSource[]) =>
    buildRenderPayload({
      parentLayerId: "render-track-1",
      frameRange: FIVE_SECONDS_FRAME_RANGE,
      renderSettings: {
        mago_engine: VideoEngine.runmux_seedance_2_5,
        prompt: "@Image1 dances to @Audio1 then @Audio2",
        resolution: "720p",
        aspect_ratio: "16:9",
        durationInSeconds: 5,
        fps: FPS
      },
      sources: selectGenerateVideoSourcesForModel(
        sources,
        "runmux_seedance_2_5"
      ),
      inputTrackId: "",
      renderEngine: "magov2",
      renderMode: RenderMode.CREDITS,
      model: runmuxSeedance2_5Model,
      fps: FPS
    });

  it("sends the clips as sources.audios in clip order, apart from the images", () => {
    const body = buildSeedanceBody([firstClip, referenceImage, secondClip]);

    expect(body.sources).toMatchObject({
      images: [{ asset_id: "image-1", type: "reference_frame" }],
      audios: [firstClip, secondClip]
    });
    expect(body.render_settings.magov2.prompt).toBe(
      "@Image1 dances to @Audio1 then @Audio2"
    );
  });

  it("sends an audio-only Seedance render with no images", () => {
    const body = buildSeedanceBody([firstClip]);

    expect(body.sources).not.toHaveProperty("images");
    expect(body.sources).toMatchObject({ audios: [firstClip] });
  });

  it("sends no audios key without a clip", () => {
    expect(buildSeedanceBody([referenceImage]).sources).not.toHaveProperty(
      "audios"
    );
  });

  it("sends MiniMax H3 Max clips with Audio N wording in the prompt", () => {
    const body = buildRenderPayload({
      parentLayerId: "render-track-1",
      frameRange: FIVE_SECONDS_FRAME_RANGE,
      renderSettings: {
        mago_engine: VideoEngine.minimax_h3_max,
        prompt: "@Image1 sings @Audio1",
        resolution: "768P",
        aspect_ratio: "16:9",
        durationInSeconds: 5,
        fps: FPS
      },
      sources: selectGenerateVideoSourcesForModel(
        [referenceImage, firstClip],
        "minimax_h3_max"
      ),
      inputTrackId: "",
      renderEngine: "magov2",
      renderMode: RenderMode.CREDITS,
      model: minimaxH3MaxModel,
      fps: FPS
    });

    expect(body.render_settings.magov2.prompt).toBe("Image 1 sings Audio 1");
    expect(body.sources).toMatchObject({ audios: [firstClip] });
  });

  it("never sends clips for a model without reference audio, even if they reach the payload", () => {
    const body = buildRenderPayload({
      parentLayerId: "render-track-1",
      frameRange: [0, 4 * FPS - 1],
      renderSettings: {
        mago_engine: VideoEngine.runmux_seedance_2_5_fl2v,
        prompt: "The ball rolls",
        resolution: "720p",
        durationInSeconds: 4,
        fps: FPS
      },
      sources: [{ asset_id: "frame-1", type: "first_frame" }, firstClip],
      inputTrackId: "",
      renderEngine: "magov2",
      renderMode: RenderMode.CREDITS,
      model: runmuxSeedance2_5Fl2vModel,
      fps: FPS
    });

    expect(body.sources).not.toHaveProperty("audios");
  });
});
