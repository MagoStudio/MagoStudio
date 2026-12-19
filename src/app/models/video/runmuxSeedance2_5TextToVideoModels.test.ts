import { SELECTABLE_SHOT_RENDER_ENGINES } from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import { RENDER_MODELS } from "./constants";
import { runmuxSeedance2_5Fl2vModel } from "./runmuxSeedance2_5Fl2vModel";
import { runmuxSeedance2_5FlashFl2vModel } from "./runmuxSeedance2_5FlashFl2vModel";
import { runmuxSeedance2_5FlashModel } from "./runmuxSeedance2_5FlashModel";
import { runmuxSeedance2_5Model } from "./runmuxSeedance2_5Model";
import { VideoEngine, VideoModelDefinition } from "./types";

const FPS = 24;

const settingsOf = (model: VideoModelDefinition) =>
  model.settingsGroups.flatMap((group) =>
    group.sections.flatMap((section) => section.settings)
  );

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

describe("Runmux Seedance 2.5 first/last-frame models", () => {
  it.each([
    [runmuxSeedance2_5FlashFl2vModel, ["480p", "720p"]],
    [runmuxSeedance2_5Fl2vModel, ["480p", "720p", "1080p"]]
  ])("%#: offers its resolutions", (model, resolutions) => {
    const resolutionSetting = settingsOf(model).find(
      (setting) => setting.key === "resolution"
    );

    expect(
      resolutionSetting?.type === "enum" &&
        resolutionSetting.options.map((option) => option.value)
    ).toEqual(resolutions);
  });

  it.each([runmuxSeedance2_5FlashFl2vModel, runmuxSeedance2_5Fl2vModel])(
    "%#: runs 4 to 30 seconds, where a reference model starts at 5",
    (model) => {
      const durationSetting = settingsOf(model).find(
        (setting) => setting.key === "durationInSeconds"
      );

      expect(durationSetting).toMatchObject({ min: 4, max: 30 });
      expect(model.renderDurationLimits.modelLimits).toMatchObject({
        minSeconds: 4,
        maxSeconds: 30
      });
      expect(
        settingsOf(runmuxSeedance2_5Model).find(
          (setting) => setting.key === "durationInSeconds"
        )
      ).toMatchObject({ min: 5 });
    }
  );

  it.each([runmuxSeedance2_5FlashFl2vModel, runmuxSeedance2_5Fl2vModel])(
    "%#: asks for one First frame and one Last frame and no reference images or aspect ratio",
    (model) => {
      const settings = settingsOf(model);

      expect(
        settings
          .filter((setting) => setting.ui === "MultiImageUploader")
          .map((setting) => [
            setting.key,
            setting.specificConfig?.sourceRoles,
            setting.specificConfig?.maxImageSlots
          ])
      ).toEqual([
        ["first_frame", ["first_frame"], 1],
        ["last_frame", ["last_frame"], 1]
      ]);
      expect(settings.map((setting) => setting.key)).not.toContain(
        "aspect_ratio"
      );
    }
  );

  it("sends no aspect_ratio and no reference image ids, with sound on", () => {
    const wireSettings = runmuxSeedance2_5Fl2vModel.formatValuesForBackend?.(
      renderSettingsFor(VideoEngine.runmux_seedance_2_5_fl2v, "720p", 4),
      {
        frameRange: [0, 4 * FPS - 1],
        fps: FPS,
        sources: [
          { asset_id: "first-1", type: "first_frame" },
          { asset_id: "reference-1", type: "reference_frame" }
        ]
      }
    );

    expect(wireSettings).not.toHaveProperty("aspect_ratio");
    expect(wireSettings?.image_ids).toBeUndefined();
    expect(wireSettings).toMatchObject({
      mago_engine: VideoEngine.runmux_seedance_2_5_fl2v,
      resolution: "720p",
      durationInSeconds: 4,
      generate_audio: true
    });
  });

  it.each([
    [runmuxSeedance2_5FlashFl2vModel, runmuxSeedance2_5FlashModel],
    [runmuxSeedance2_5Fl2vModel, runmuxSeedance2_5Model]
  ])("%#: is priced like its reference sibling", (model, sibling) => {
    const priceOf = (priced: VideoModelDefinition) =>
      priced.calcEstimatedRenderTime(
        renderSettingsFor(priced.name, "720p", 8),
        8 * FPS
      ).impactToShow;

    expect(priceOf(model)).toBe(priceOf(sibling));
  });

  it.each([runmuxSeedance2_5FlashFl2vModel, runmuxSeedance2_5Fl2vModel])(
    "%#: is not in the Video to Video model list or the Director and agent plan engine list",
    (model) => {
      expect(
        RENDER_MODELS.map((renderModel) => renderModel.name)
      ).not.toContain(model.name);
      expect(SELECTABLE_SHOT_RENDER_ENGINES as readonly string[]).not.toContain(
        model.name
      );
    }
  );
});
