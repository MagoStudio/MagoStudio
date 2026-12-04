import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import { buildGenerateVideoRenderSettings } from "./buildGenerateVideoRenderSettings";
import { GenerateVideoFormValues } from "./generateVideoFormSchema";
import { readGenerateVideoClipboard } from "./readGenerateVideoClipboard";

const formValues = (
  overrides: Partial<GenerateVideoFormValues> = {}
): GenerateVideoFormValues => ({
  model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  prompt: "  A fox runs through snow at dawn  ",
  resolution: "720p",
  durationSeconds: 10,
  aspectRatio: "9:16",
  isSafetyOn: true,
  ...overrides
});

describe("buildGenerateVideoRenderSettings", () => {
  it("round-trips numbered local H3 reference tags between the editor and a rendered take", () => {
    const settings = buildGenerateVideoRenderSettings(
      formValues({
        model: "minimax_h3_local",
        prompt: "@image2 follows @Image1 past @Image1"
      }),
      { isRunmuxSafeModeOptOutAvailableForUser: false }
    );
    expect(settings.prompt).toBe(
      "<Picture 2> follows <Picture 1> past <Picture 1>"
    );
    expect(readGenerateVideoClipboard(settings, false).form.prompt).toBe(
      "@Image2 follows @Image1 past @Image1"
    );
  });

  it("turns the form into the render settings of the chosen engine, with sound always on", () => {
    expect(
      buildGenerateVideoRenderSettings(formValues(), {
        isRunmuxSafeModeOptOutAvailableForUser: true
      })
    ).toEqual({
      mago_engine: "runmux_seedance_2_5_flash",
      prompt: "A fox runs through snow at dawn",
      resolution: "720p",
      aspect_ratio: "9:16",
      generate_audio: true,
      safe_mode: true,
      durationInSeconds: 10,
      fps: 24
    });
  });

  it("names the Seedance 2.5 engine when that model is chosen", () => {
    expect(
      buildGenerateVideoRenderSettings(
        formValues({ model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE }),
        { isRunmuxSafeModeOptOutAvailableForUser: true }
      ).mago_engine
    ).toBe("runmux_seedance_2_5");
  });

  it("turns Safety off when the user may opt out and switched it off", () => {
    expect(
      buildGenerateVideoRenderSettings(formValues({ isSafetyOn: false }), {
        isRunmuxSafeModeOptOutAvailableForUser: true
      }).safe_mode
    ).toBe(false);
  });

  it("keeps Safety on for a user who may not opt out, whatever the form says", () => {
    expect(
      buildGenerateVideoRenderSettings(formValues({ isSafetyOn: false }), {
        isRunmuxSafeModeOptOutAvailableForUser: false
      }).safe_mode
    ).toBe(true);
  });
});
