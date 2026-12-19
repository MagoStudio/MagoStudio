import { SourceAudio, SourceImage } from "@domains/renders/types";
import { describe, expect, it } from "vitest";

import {
  replaceGenerateVideoSourcesOfModel,
  isFirstFrameMissing,
  selectGenerateVideoSourcesForModel
} from "./selectGenerateVideoSourcesForModel";

const reference = (asset_id: string): SourceImage => ({
  asset_id,
  type: "reference_frame"
});
const clip = (asset_id: string): SourceAudio => ({
  asset_id,
  type: "reference_audio"
});
const first = (asset_id: string): SourceImage => ({
  asset_id,
  type: "first_frame"
});
const last = (asset_id: string): SourceImage => ({
  asset_id,
  type: "last_frame"
});

describe("selectGenerateVideoSourcesForModel", () => {
  const everything: SourceImage[] = [
    reference("r1"),
    last("b"),
    first("a"),
    reference("r2")
  ];

  it.each([
    "runmux_seedance_2_5_fl2v",
    "runmux_seedance_2_5_flash_fl2v"
  ] as const)("requires a first frame for %s", (model) => {
    expect(isFirstFrameMissing([], model)).toBe(true);
    expect(isFirstFrameMissing([last("end"), reference("other")], model)).toBe(
      true
    );
    expect(isFirstFrameMissing([first("start")], model)).toBe(false);
  });
  it("allows text-only generation with reference models", () => {
    expect(isFirstFrameMissing([], "runmux_seedance_2_5")).toBe(false);
  });

  it("keeps only the frames, first then last, for a first/last-frame model", () => {
    expect(
      selectGenerateVideoSourcesForModel(everything, "runmux_seedance_2_5_fl2v")
    ).toEqual([first("a"), last("b")]);
  });

  it("keeps a first frame alone when there is no last frame", () => {
    expect(
      selectGenerateVideoSourcesForModel(
        [reference("r1"), first("a")],
        "runmux_seedance_2_5_flash_fl2v"
      )
    ).toEqual([first("a")]);
  });

  it("keeps only the reference images for a reference model", () => {
    expect(
      selectGenerateVideoSourcesForModel(everything, "runmux_seedance_2_5")
    ).toEqual([reference("r1"), reference("r2")]);
    expect(
      selectGenerateVideoSourcesForModel(everything, "minimax_h3_max")
    ).toEqual([reference("r1"), reference("r2")]);
  });

  it("keeps the first of several first frames and last frames", () => {
    expect(
      selectGenerateVideoSourcesForModel(
        [first("a"), first("a2"), last("b"), last("b2")],
        "runmux_seedance_2_5_fl2v"
      )
    ).toEqual([first("a"), last("b")]);
  });

  it("drops every other source role, such as key frames and element references", () => {
    const otherRoles: SourceImage[] = [
      { asset_id: "k", type: "key_frame", index: 0 },
      { asset_id: "e", type: "element_reference", index: 0 },
      { asset_id: "m", type: "motion_reference" }
    ];

    expect(
      selectGenerateVideoSourcesForModel(
        [...otherRoles, first("a")],
        "runmux_seedance_2_5_fl2v"
      )
    ).toEqual([first("a")]);
    expect(
      selectGenerateVideoSourcesForModel(
        [...otherRoles, reference("r1")],
        "runmux_seedance_2_5"
      )
    ).toEqual([reference("r1")]);
  });

  it("keeps the clips, in order, for Seedance 2.5, Seedance 2.5 Flash and MiniMax H3 Max", () => {
    const withClips = [clip("c1"), reference("r1"), first("a"), clip("c2")];

    for (const model of [
      "runmux_seedance_2_5",
      "runmux_seedance_2_5_flash",
      "minimax_h3_max"
    ] as const) {
      expect(selectGenerateVideoSourcesForModel(withClips, model)).toEqual([
        clip("c1"),
        reference("r1"),
        clip("c2")
      ]);
    }
  });

  it("sends no clip for a first/last-frame model", () => {
    expect(
      selectGenerateVideoSourcesForModel(
        [clip("c1"), first("a")],
        "runmux_seedance_2_5_fl2v"
      )
    ).toEqual([first("a")]);
  });

  it("sends nothing when the set for the model is empty", () => {
    expect(
      selectGenerateVideoSourcesForModel(
        [first("a")],
        "runmux_seedance_2_5_flash"
      )
    ).toEqual([]);
  });
});

describe("replaceGenerateVideoSourcesOfModel", () => {
  it("replaces the frames and keeps the reference images when a first/last-frame take is pasted", () => {
    expect(
      replaceGenerateVideoSourcesOfModel(
        [reference("r1"), first("old")],
        [first("a"), last("b")],
        "runmux_seedance_2_5_fl2v"
      )
    ).toEqual([reference("r1"), first("a"), last("b")]);
  });

  it("keeps the current frames when a first/last-frame paste carries none", () => {
    expect(
      replaceGenerateVideoSourcesOfModel(
        [reference("r1"), first("a")],
        [],
        "runmux_seedance_2_5_fl2v"
      )
    ).toEqual([reference("r1"), first("a")]);
  });

  it("replaces the reference images and keeps the frames when a reference take is pasted", () => {
    expect(
      replaceGenerateVideoSourcesOfModel(
        [reference("old"), first("a")],
        [reference("r1")],
        "runmux_seedance_2_5"
      )
    ).toEqual([first("a"), reference("r1")]);
  });

  it("keeps the clips when a first/last-frame take is pasted", () => {
    expect(
      replaceGenerateVideoSourcesOfModel(
        [reference("r1"), clip("c1"), first("old")],
        [first("a")],
        "runmux_seedance_2_5_fl2v"
      )
    ).toEqual([reference("r1"), clip("c1"), first("a")]);
  });

  it("replaces the clips with the pasted ones when a reference take is pasted", () => {
    expect(
      replaceGenerateVideoSourcesOfModel(
        [reference("old"), clip("old-clip"), first("a")],
        [reference("r1"), clip("c1")],
        "runmux_seedance_2_5"
      )
    ).toEqual([first("a"), reference("r1"), clip("c1")]);
  });
});
