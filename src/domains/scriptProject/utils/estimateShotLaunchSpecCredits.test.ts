import { VideoEngine } from "@models/video/types";
import { SheetGroup } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "../constants";

import { estimateShotLaunchSpecCredits } from "./estimateShotLaunchSpecCredits";
import { estimateShotRenderCredits } from "./estimateShotRenderCredits";

const LAUNCHED_OUTPUT_SIZE: [number, number] = [768, 1368];

const sheetGroups = [
  {
    token: "hero",
    kind: "character",
    images: [{ asset_id: "hero-image", size: [1024, 1024] }]
  }
] as unknown as SheetGroup[];

describe("estimateShotLaunchSpecCredits", () => {
  it("prices the engine, length, retries, output size and references the Shot was launched with", () => {
    expect(
      estimateShotLaunchSpecCredits(
        {
          settings: {
            engine: VideoEngine.minimax_reference,
            frame_range: [0, 72],
            max_quality_retries: 2
          },
          output_size: LAUNCHED_OUTPUT_SIZE,
          references: { characters: ["hero-image"] }
        },
        sheetGroups
      )
    ).toBe(
      3 *
        estimateShotRenderCredits({
          shotEngine: VideoEngine.minimax_reference,
          outputSize: LAUNCHED_OUTPUT_SIZE,
          shotFrames: 73,
          referenceImageSizes: [[1024, 1024]]
        })
    );
  });

  it("charges one attempt on a Seedance engine, which cannot retry quality checks", () => {
    expect(
      estimateShotLaunchSpecCredits(
        {
          settings: {
            engine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
            frame_range: [0, 120],
            max_quality_retries: 2
          },
          output_size: LAUNCHED_OUTPUT_SIZE,
          references: {}
        },
        []
      )
    ).toBe(
      estimateShotRenderCredits({
        shotEngine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
        outputSize: LAUNCHED_OUTPUT_SIZE,
        shotFrames: 120,
        referenceImageSizes: []
      })
    );
  });

  it("counts the previous Shot's frame as a reference for a continuing Shot", () => {
    expect(
      estimateShotLaunchSpecCredits(
        {
          settings: {
            engine: HAPPY_WAN_SHOT_RENDER_ENGINE,
            frame_range: [0, 120],
            prime: true
          },
          output_size: LAUNCHED_OUTPUT_SIZE,
          references: {},
          sequential: { mode: "last_frame" }
        },
        []
      )
    ).toBe(
      estimateShotRenderCredits({
        shotEngine: HAPPY_WAN_SHOT_RENDER_ENGINE,
        outputSize: LAUNCHED_OUTPUT_SIZE,
        shotFrames: 120,
        referenceImageSizes: [LAUNCHED_OUTPUT_SIZE],
        isHappyWanPrimeSelected: true
      })
    );
  });

  it.each([
    [
      "an engine that is not a Shot render engine",
      { settings: { engine: "v5.0.0", frame_range: [0, 72] } }
    ],
    ["no frame range", { settings: { engine: VideoEngine.minimax_reference } }]
  ])("cannot price a Shot launched with %s", (_case, partialSpec) => {
    expect(
      estimateShotLaunchSpecCredits(
        {
          output_size: LAUNCHED_OUTPUT_SIZE,
          references: {},
          ...(partialSpec as { settings: { engine: string } })
        },
        []
      )
    ).toBeUndefined();
  });

  it("cannot price a Shot whose launch recorded no output size", () => {
    expect(
      estimateShotLaunchSpecCredits(
        {
          settings: {
            engine: VideoEngine.minimax_reference,
            frame_range: [0, 72]
          },
          output_size: [],
          references: {}
        },
        []
      )
    ).toBeUndefined();
  });
});
