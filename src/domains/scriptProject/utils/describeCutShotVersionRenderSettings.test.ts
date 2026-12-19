import { describe, expect, it } from "vitest";

import { describeCutShotVersionRenderSettings } from "./describeCutShotVersionRenderSettings";

describe("describeCutShotVersionRenderSettings", () => {
  it("names the engine and the quality the version was rendered at", () => {
    expect(
      describeCutShotVersionRenderSettings({
        render_spec: {
          settings: { engine: "seedance_2_5" },
          output_size: [1280, 720]
        }
      })
    ).toEqual({
      engineLabelKey: "script_project.shot_render_engine_seedance_2_5.label",
      qualityLabel: "720p",
      isScenePreview: false
    });
  });

  it("recognises a version rendered as a free scene preview", () => {
    expect(
      describeCutShotVersionRenderSettings({
        render_spec: {
          settings: { engine: "v9.1.0" },
          output_size: [854, 480],
          preview: true
        }
      })
    ).toMatchObject({ isScenePreview: true, qualityLabel: "480p" });
  });

  it.each([
    [
      "runmux_seedance_2_5",
      "script_project.shot_render_engine_runmux_seedance_2_5.label"
    ],
    [
      "runmux_ark_seedance_2_5",
      "script_project.shot_render_engine_runmux_ark_seedance_2_5.label"
    ]
  ])("names the Runmux engine %s", (engine, engineLabelKey) => {
    expect(
      describeCutShotVersionRenderSettings({
        render_spec: { settings: { engine }, output_size: [1280, 720] }
      }).engineLabelKey
    ).toBe(engineLabelKey);
  });

  it("reads quality from the short side of a portrait output", () => {
    expect(
      describeCutShotVersionRenderSettings({
        render_spec: { output_size: [1080, 1920] }
      }).qualityLabel
    ).toBe("1080p");
  });

  it("leaves out an engine it has no name for", () => {
    expect(
      describeCutShotVersionRenderSettings({
        render_spec: { settings: { engine: "unknown_engine" } }
      }).engineLabelKey
    ).toBeUndefined();
  });

  it("describes nothing when the version has no render spec", () => {
    expect(describeCutShotVersionRenderSettings({ render_spec: null })).toEqual(
      {
        engineLabelKey: undefined,
        qualityLabel: undefined,
        isScenePreview: false
      }
    );
  });
});
