import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";
import { readGenerateVideoFormValuesFromRenderSettings } from "./readGenerateVideoFormValuesFromRenderSettings";
import { writeGenerateVideoFormValuesToRenderSettings } from "./writeGenerateVideoFormValuesToRenderSettings";

const DEFAULT_PROMPT = "a serene underwater portrait";

const editedFormValues: GenerateVideoFormValues = {
  model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  prompt: "A fox runs through snow at dawn",
  resolution: "1080p",
  durationSeconds: 8,
  aspectRatio: "16:9",
  isSafetyOn: false
};

describe("Generate video form values in the render settings store", () => {
  it("shows the defaults while the store still holds another model's settings", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        {
          selectedModelName: VideoEngine.seedance_2_5,
          values: { prompt: "Use @video1 as a reference", resolution: "720p" }
        },
        DEFAULT_PROMPT
      )
    ).toEqual({
      model: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
      prompt: DEFAULT_PROMPT,
      resolution: "480p",
      durationSeconds: 5,
      aspectRatio: "9:16",
      isSafetyOn: true
    });
  });

  it("reads back every field it wrote, as after a reload", () => {
    const storedRenderSettings = writeGenerateVideoFormValuesToRenderSettings(
      {
        selectedModelName: VideoEngine.seedance_2_5,
        values: { unrelated_setting: 3 },
        sources: [{ asset_id: "reference-1", type: "reference_frame" }]
      },
      editedFormValues
    );

    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        storedRenderSettings,
        DEFAULT_PROMPT
      )
    ).toEqual(editedFormValues);
    expect(storedRenderSettings.sources).toEqual([
      { asset_id: "reference-1", type: "reference_frame" }
    ]);
    expect(storedRenderSettings.values.unrelated_setting).toBe(3);
  });

  it("selects the chosen engine in the store, so reference images are read for it", () => {
    expect(
      writeGenerateVideoFormValuesToRenderSettings(
        { values: {} },
        editedFormValues
      )
    ).toMatchObject({
      selectedModelName: "runmux_seedance_2_5",
      values: { mago_engine: "runmux_seedance_2_5" }
    });
  });

  it("keeps a prompt the user cleared", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        writeGenerateVideoFormValuesToRenderSettings(
          { values: {} },
          { ...editedFormValues, prompt: "" }
        ),
        DEFAULT_PROMPT
      ).prompt
    ).toBe("");
  });
});
