import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { DEFAULT_RENDER_MODEL } from "@models/video/constants";
import { extractDefaultVideoSettings } from "@models/video/extractDefaultVideoSettings";
import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  GenerateVideoFormValues
} from "./generateVideoFormSchema";
import { readGenerateVideoFormValuesFromRenderSettings } from "./readGenerateVideoFormValuesFromRenderSettings";
import { writeGenerateVideoFormValuesToRenderSettings } from "./writeGenerateVideoFormValuesToRenderSettings";

const DEFAULT_PROMPT = "a serene underwater portrait";

const editedFormValues: GenerateVideoFormValues = {
  model: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  prompt: "A fox runs through snow at dawn",
  resolution: "1080p",
  durationSeconds: 8,
  aspectRatio: "16:9",
  isSafetyOn: false,
  isDraftModeOn: true,
  isHappyWanPrimeSelected: false
};

describe("Generate video form values in the render settings store", () => {
  it.each([
    ["runmux_seedance_2_5_fl2v", 4],
    ["runmux_seedance_2_5_flash_fl2v", 4],
    ["runmux_seedance_2_5", 5]
  ] as const)(
    "reads a stored 4 s duration on %s as %i s",
    (selectedModelName, expectedSeconds) => {
      expect(
        readGenerateVideoFormValuesFromRenderSettings(
          {
            selectedModelName: selectedModelName as VideoEngine,
            values: { durationInSeconds: 4 }
          },
          DEFAULT_PROMPT
        ).durationSeconds
      ).toBe(expectedSeconds);
    }
  );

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
      isSafetyOn: true,
      isDraftModeOn: false,
      isHappyWanPrimeSelected: false
    });
  });

  it("shows the defaults while the store still holds the untouched video to video default", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        {
          selectedModelName: DEFAULT_RENDER_MODEL.name,
          values: extractDefaultVideoSettings(DEFAULT_RENDER_MODEL)
        },
        DEFAULT_PROMPT
      )
    ).toEqual({
      ...GENERATE_VIDEO_FORM_DEFAULT_VALUES,
      prompt: DEFAULT_PROMPT
    });
  });

  it("reads back every field it wrote, as after a reload", () => {
    const storedRenderSettings = writeGenerateVideoFormValuesToRenderSettings(
      {
        selectedModelName: VideoEngine.seedance_2_5,
        values: { unrelated_setting: 3 },
        sources: [{ asset_id: "reference-1", type: "reference_frame" as const }]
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

  it("reads back HappyWan's Ultra quality and the prompt exactly as typed", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        {
          selectedModelName: VideoEngine.happy_wan,
          values: {
            prompt: "@Image1 holds a poster reading Video 2",
            prime: true,
            durationInSeconds: 40
          }
        },
        DEFAULT_PROMPT
      )
    ).toMatchObject({
      model: "happy_wan",
      prompt: "@Image1 holds a poster reading Video 2",
      isHappyWanPrimeSelected: true,
      durationSeconds: 40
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

  it("restores HappyWan's tags for the stored images and audio clip", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        {
          selectedModelName: VideoEngine.happy_wan,
          values: {
            prompt: "Image 1 meets Image 2 to Audio 1",
            durationInSeconds: 5
          },
          sources: [
            { asset_id: "image-1", type: "reference_frame" },
            { asset_id: "image-2", type: "reference_frame" },
            { asset_id: "audio-1", type: "reference_audio" }
          ]
        },
        DEFAULT_PROMPT
      ).prompt
    ).toBe("@Image1 meets @Image2 to @Audio1");
  });

  it("leaves a HappyWan slot without a stored reference plain", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        {
          selectedModelName: VideoEngine.happy_wan,
          values: { prompt: "Image 1 and Image 2", durationInSeconds: 5 },
          sources: [{ asset_id: "image-1", type: "reference_frame" }]
        },
        DEFAULT_PROMPT
      ).prompt
    ).toBe("@Image1 and Image 2");
  });

  it("still restores Minimax's tags", () => {
    expect(
      readGenerateVideoFormValuesFromRenderSettings(
        {
          selectedModelName: VideoEngine.minimax_h3_max,
          values: { prompt: "Image 1 sings Audio 1", durationInSeconds: 5 },
          sources: []
        },
        DEFAULT_PROMPT
      ).prompt
    ).toBe("@Image1 sings @Audio1");
  });
});
