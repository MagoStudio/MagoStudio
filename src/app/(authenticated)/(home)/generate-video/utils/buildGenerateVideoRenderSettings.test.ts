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
  isDraftModeOn: false,
  isHappyWanPrimeSelected: false,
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
        isRunmuxSafeModeOptOutAvailableForUser: true,
        draftRenderOptions: undefined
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

  it("sends a first/last-frame model without an aspect ratio, with sound on and its own minimum duration", () => {
    const renderSettings = buildGenerateVideoRenderSettings(
      formValues({
        model: "runmux_seedance_2_5_fl2v",
        durationSeconds: 4,
        aspectRatio: "16:9"
      }),
      {
        isRunmuxSafeModeOptOutAvailableForUser: true,
        draftRenderOptions: undefined
      }
    );

    expect(renderSettings).not.toHaveProperty("aspect_ratio");
    expect(renderSettings).toMatchObject({
      mago_engine: "runmux_seedance_2_5_fl2v",
      generate_audio: true,
      safe_mode: true,
      durationInSeconds: 4
    });
  });

  it("names the Seedance 2.5 engine when that model is chosen", () => {
    expect(
      buildGenerateVideoRenderSettings(
        formValues({ model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE }),
        {
          isRunmuxSafeModeOptOutAvailableForUser: true,
          draftRenderOptions: undefined
        }
      ).mago_engine
    ).toBe("runmux_seedance_2_5");
  });

  it("turns Safety off when the user may opt out and switched it off", () => {
    expect(
      buildGenerateVideoRenderSettings(formValues({ isSafetyOn: false }), {
        isRunmuxSafeModeOptOutAvailableForUser: true,
        draftRenderOptions: undefined
      }).safe_mode
    ).toBe(false);
  });

  it("keeps Safety on for a user who may not opt out, whatever the form says", () => {
    expect(
      buildGenerateVideoRenderSettings(formValues({ isSafetyOn: false }), {
        isRunmuxSafeModeOptOutAvailableForUser: false,
        draftRenderOptions: undefined
      }).safe_mode
    ).toBe(true);
  });

  describe("Draft mode", () => {
    const draftRenderOptions = {
      draft_engines: ["runmux_seedance_2_5"],
      draft_resolution: "480p",
      final_resolutions: ["1080p"]
    };

    it("sends a Seedance 2.5 draft at the draft resolution", () => {
      expect(
        buildGenerateVideoRenderSettings(
          formValues({
            model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
            resolution: "1080p",
            isDraftModeOn: true
          }),
          { isRunmuxSafeModeOptOutAvailableForUser: true, draftRenderOptions }
        )
      ).toMatchObject({ draft: true, resolution: "480p" });
    });

    it("never sends draft for an engine the backend does not list", () => {
      const renderSettings = buildGenerateVideoRenderSettings(
        formValues({ resolution: "1080p", isDraftModeOn: true }),
        { isRunmuxSafeModeOptOutAvailableForUser: true, draftRenderOptions }
      );
      expect(renderSettings).not.toHaveProperty("draft");
      expect(renderSettings.resolution).toBe("1080p");
    });

    it("sends no draft flag while Draft is off", () => {
      expect(
        buildGenerateVideoRenderSettings(
          formValues({ model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE }),
          { isRunmuxSafeModeOptOutAvailableForUser: true, draftRenderOptions }
        )
      ).not.toHaveProperty("draft");
    });
  });

  it.each([true, false])(
    "sends HappyWan's Quality as prime %s, sound on and no Safety",
    (isHappyWanPrimeSelected) => {
      expect(
        buildGenerateVideoRenderSettings(
          formValues({
            model: "happy_wan",
            prompt: "@Image1 walks",
            isSafetyOn: false,
            isHappyWanPrimeSelected
          }),
          {
            isRunmuxSafeModeOptOutAvailableForUser: true,
            draftRenderOptions: undefined
          }
        )
      ).toEqual({
        mago_engine: "happy_wan",
        prompt: "@Image1 walks",
        resolution: "720p",
        aspect_ratio: "9:16",
        generate_audio: true,
        prime: isHappyWanPrimeSelected,
        durationInSeconds: 10,
        fps: 24
      });
    }
  );

  it("never sends prime for Seedance", () => {
    expect(
      buildGenerateVideoRenderSettings(
        formValues({ isHappyWanPrimeSelected: true }),
        {
          isRunmuxSafeModeOptOutAvailableForUser: true,
          draftRenderOptions: undefined
        }
      )
    ).not.toHaveProperty("prime");
  });
});
