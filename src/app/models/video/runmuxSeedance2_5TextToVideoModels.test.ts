import { describe, expect, it } from "vitest";

import { runmuxSeedance2_5FlashModel } from "./runmuxSeedance2_5FlashModel";
import { runmuxSeedance2_5Model } from "./runmuxSeedance2_5Model";
import { VideoEngine } from "./types";

const FPS = 24;

const renderSettingsFor = (
  engine: VideoEngine,
  resolution: string,
  durationInSeconds: number
) => ({
  mago_engine: engine,
  prompt: "A fox runs through snow at dawn",
  resolution,
  aspect_ratio: "9:16",
  durationInSeconds
});

describe("Runmux Seedance 2.5 text-to-video models", () => {
  it.each([
    [runmuxSeedance2_5FlashModel, VideoEngine.runmux_seedance_2_5_flash],
    [runmuxSeedance2_5Model, VideoEngine.runmux_seedance_2_5]
  ])("%#: never shows in the model picker", (model, engine) => {
    expect(model.name).toBe(engine);
    expect(model.status).toBe("hidden");
    expect(model.modeAvailability?.isRelaxedModeAvailable).toBe(false);
  });

  it("sends the prompt-only settings the backend's Seedance 2.5 branch reads", () => {
    const frameRange = [0, 10 * FPS - 1];
    const wireSettings = runmuxSeedance2_5FlashModel.formatValuesForBackend?.(
      renderSettingsFor(VideoEngine.runmux_seedance_2_5_flash, "480p", 10),
      { frameRange, fps: FPS, sources: [] }
    );

    expect(wireSettings).toEqual({
      mago_engine: VideoEngine.runmux_seedance_2_5_flash,
      prompt: "A fox runs through snow at dawn",
      resolution: "480p",
      aspect_ratio: "9:16",
      generate_audio: true,
      durationInSeconds: 10,
      frameRangeSeconds: [0, (10 * FPS - 1) / FPS],
      fps: FPS
    });
    expect(wireSettings?.image_ids).toBeUndefined();
  });

  it("always generates sound, whatever the settings say", () => {
    const wireSettings = runmuxSeedance2_5FlashModel.formatValuesForBackend?.(
      {
        ...renderSettingsFor(VideoEngine.runmux_seedance_2_5_flash, "480p", 5),
        generate_audio: false
      },
      { frameRange: [0, 5 * FPS - 1], fps: FPS, sources: [] }
    );

    expect(wireSettings?.generate_audio).toBe(true);
  });

  it("sends the reference images as image_ids, up to 9, and passes the sources through", () => {
    const referenceImageSources = Array.from({ length: 10 }, (_, index) => ({
      asset_id: `reference-${index + 1}`,
      type: "reference_frame" as const
    }));
    const context = {
      frameRange: [0, 5 * FPS - 1],
      fps: FPS,
      sources: referenceImageSources
    };

    expect(
      runmuxSeedance2_5Model.formatValuesForBackend?.(
        renderSettingsFor(VideoEngine.runmux_seedance_2_5, "720p", 5),
        context
      )?.image_ids
    ).toEqual(
      referenceImageSources.slice(0, 9).map((source) => source.asset_id)
    );
    expect(
      runmuxSeedance2_5Model.formatSourcesForBackend?.({}, context)
    ).toEqual(referenceImageSources);
  });

  it.each([
    [runmuxSeedance2_5FlashModel, "480p", 5, 412],
    [runmuxSeedance2_5FlashModel, "480p", 10, 815],
    [runmuxSeedance2_5FlashModel, "720p", 10, 1822],
    [runmuxSeedance2_5Model, "480p", 10, 1246],
    [runmuxSeedance2_5Model, "1080p", 10, 6837]
  ])(
    "%#: prices %s for %i s at the backend's Runmux rate (%i credits)",
    (model, resolution, durationInSeconds, expectedCredits) => {
      const { impactToShow } = model.calcEstimatedRenderTime(
        renderSettingsFor(model.name, resolution, durationInSeconds),
        durationInSeconds * FPS
      );

      expect(impactToShow).toBe(expectedCredits);
    }
  );
});
