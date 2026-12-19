import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import {
  GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL,
  GenerateVideoModel
} from "../constants";

import { findReferenceAudioTagErrorInPrompt } from "./findReferenceAudioTagErrorInPrompt";

const SEEDANCE_MAX_CLIPS = 10;
const MINIMAX_MAX_CLIPS = 3;

describe("findReferenceAudioTagErrorInPrompt", () => {
  it("accepts a prompt with no clip and no audio tag", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "A fox runs @Image1",
        referenceAudioAssetIds: [],
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })
    ).toBeNull();
  });

  it("accepts every clip tagged once", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "dance to @Audio1 and sing @audio2",
        referenceAudioAssetIds: ["clip-1", "clip-2"],
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })
    ).toBeNull();
  });

  it("refuses a tag past the last clip", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "dance @Audio1 then @Audio2",
        referenceAudioAssetIds: ["clip-1"],
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_audio.tag_without_clip",
      translationValues: { slot: "2" }
    });
  });

  it("refuses a clip the prompt never tags", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "dance @Audio1",
        referenceAudioAssetIds: ["clip-1", "clip-2"],
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_audio.clip_without_tag",
      translationValues: { slot: 2 }
    });
  });

  it("refuses @Audio4 on Minimax H3 Max, which takes 3 clips", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "@Audio4",
        referenceAudioAssetIds: ["clip-1"],
        maxReferenceAudioClipCount: MINIMAX_MAX_CLIPS
      })
    ).toEqual({
      translationKey: "generate_video_page.reference_audio.tag_out_of_range",
      translationValues: { maxReferenceAudioClipCount: 3, slot: "4" }
    });
  });

  it("accepts @Audio10 on Seedance 2.5, which takes 10 clips", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: Array.from(
          { length: 10 },
          (_, index) => `@Audio${index + 1}`
        ).join(" "),
        referenceAudioAssetIds: Array.from(
          { length: 10 },
          (_, index) => `clip-${index + 1}`
        ),
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })
    ).toBeNull();
  });

  it("refuses @Audio0 and a zero-padded slot", () => {
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "@Audio0",
        referenceAudioAssetIds: ["clip-1"],
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })?.translationKey
    ).toBe("generate_video_page.reference_audio.tag_out_of_range");
    expect(
      findReferenceAudioTagErrorInPrompt({
        prompt: "@Audio01",
        referenceAudioAssetIds: ["clip-1"],
        maxReferenceAudioClipCount: SEEDANCE_MAX_CLIPS
      })?.translationKey
    ).toBe("generate_video_page.reference_audio.tag_out_of_range");
  });
});

describe("GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL", () => {
  it("gives Seedance 2.5 10 clips trimmed to 30 s", () => {
    expect(
      GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL[
        RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
      ]
    ).toEqual({
      maxReferenceAudioClipCount: 10,
      maxReferenceAudioTotalSeconds: 30,
      isLongerReferenceAudioTrimmedToFit: true
    });
  });

  it("gives Minimax H3 Max 3 clips refused past 15 s", () => {
    expect(
      GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL[
        MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
      ]
    ).toEqual({
      maxReferenceAudioClipCount: 3,
      maxReferenceAudioTotalSeconds: 15,
      isLongerReferenceAudioTrimmedToFit: false
    });
  });

  it.each([
    RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE
  ] as GenerateVideoModel[])(
    "offers no audio on the First/Last Frame model %s",
    (model) => {
      expect(
        GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL[model]
      ).toBeUndefined();
    }
  );
});
