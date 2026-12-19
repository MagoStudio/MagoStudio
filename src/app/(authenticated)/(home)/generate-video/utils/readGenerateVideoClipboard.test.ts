import { describe, expect, it } from "vitest";

import { readGenerateVideoClipboard } from "./readGenerateVideoClipboard";

const payload = {
  mago_engine: "runmux_seedance_2_5_flash",
  resolution: "480p",
  prompt: "@Image2 follows @Image1",
  durationInSeconds: 7,
  aspect_ratio: "9:16",
  safe_mode: false,
  image_ids: ["first", "second"]
};

describe("Generate Video clipboard", () => {
  it("restores ordered track references and applies the current user's Safety permission", () => {
    const { form, sources } = readGenerateVideoClipboard(payload, false);
    expect(form).toEqual({
      model: payload.mago_engine,
      resolution: "480p",
      prompt: payload.prompt,
      durationSeconds: 7,
      aspectRatio: "9:16",
      isSafetyOn: true,
      isDraftModeOn: false,
      isHappyWanPrimeSelected: false
    });
    expect(sources.map((source) => source.asset_id)).toEqual(payload.image_ids);
    expect(
      readGenerateVideoClipboard({ ...payload, sources: [] }, true)
    ).toMatchObject({
      form: { isSafetyOn: false },
      sources: []
    });
  });

  it("restores the frames and model of a first/last-frame take that has no aspect ratio", () => {
    const { aspect_ratio: _aspectRatio, ...withoutAspectRatio } = payload;
    const { form, sources } = readGenerateVideoClipboard(
      {
        ...withoutAspectRatio,
        mago_engine: "runmux_seedance_2_5_fl2v",
        durationInSeconds: 4,
        image_ids: undefined,
        sources: [
          { asset_id: "frame-a", type: "first_frame" },
          { asset_id: "frame-b", type: "last_frame" }
        ]
      },
      true
    );

    expect(form.model).toBe("runmux_seedance_2_5_fl2v");
    expect(form.durationSeconds).toBe(4);
    expect(form).not.toHaveProperty("aspectRatio");
    expect(sources).toEqual([
      { asset_id: "frame-a", type: "first_frame" },
      { asset_id: "frame-b", type: "last_frame" }
    ]);
  });

  it("ignores a stale aspect ratio on a first/last-frame take", () => {
    const { form } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "runmux_seedance_2_5_flash_fl2v",
        durationInSeconds: 4,
        aspect_ratio: "16:9",
        image_ids: undefined,
        sources: [{ asset_id: "frame-a", type: "first_frame" }]
      },
      true
    );

    expect(form).not.toHaveProperty("aspectRatio");
  });

  it("drops reference images pasted with a first/last-frame engine and keeps one first and one last frame", () => {
    const { sources } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "runmux_seedance_2_5_fl2v",
        image_ids: undefined,
        sources: [
          { asset_id: "ref-1", type: "reference_frame" },
          { asset_id: "last-1", type: "last_frame" },
          { asset_id: "first-1", type: "first_frame" },
          { asset_id: "first-2", type: "first_frame" },
          { asset_id: "last-2", type: "last_frame" }
        ]
      },
      true
    );

    expect(sources).toEqual([
      { asset_id: "first-1", type: "first_frame" },
      { asset_id: "last-1", type: "last_frame" }
    ]);
  });

  it("keeps a last frame that has no first frame, leaving the verdict to the backend", () => {
    const { sources } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "runmux_seedance_2_5_fl2v",
        image_ids: undefined,
        sources: [{ asset_id: "last-1", type: "last_frame" }]
      },
      true
    );

    expect(sources).toEqual([{ asset_id: "last-1", type: "last_frame" }]);
  });

  it("drops frames pasted with a reference engine", () => {
    const { sources } = readGenerateVideoClipboard(
      {
        ...payload,
        image_ids: undefined,
        sources: [
          { asset_id: "first-1", type: "first_frame" },
          { asset_id: "ref-1", type: "reference_frame" }
        ]
      },
      true
    );

    expect(sources).toEqual([{ asset_id: "ref-1", type: "reference_frame" }]);
  });

  it("restores Draft mode from a copied draft render", () => {
    expect(
      readGenerateVideoClipboard(
        { ...payload, mago_engine: "runmux_seedance_2_5", draft: true },
        true
      ).form.isDraftModeOn
    ).toBe(true);
  });

  it("restores @ImageN tags in a MiniMax prompt copied from a rendered Render Track", () => {
    const { form } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "minimax_h3_max",
        resolution: "768P",
        prompt: "Image 1 walks past Image 2"
      },
      true
    );
    expect(form.prompt).toBe("@Image1 walks past @Image2");
  });

  it("keeps a 30 s Seedance duration and clamps a MiniMax H3 Max one to 15 s", () => {
    expect(
      readGenerateVideoClipboard({ ...payload, durationInSeconds: 30 }, true)
        .form.durationSeconds
    ).toBe(30);
    expect(
      readGenerateVideoClipboard(
        {
          ...payload,
          mago_engine: "minimax_h3_max",
          resolution: "768P",
          durationInSeconds: 30
        },
        true
      ).form.durationSeconds
    ).toBe(15);
  });

  it("clamps a 40 s duration to 30 s on Seedance and keeps it on HappyWan", () => {
    expect(
      readGenerateVideoClipboard({ ...payload, durationInSeconds: 40 }, true)
        .form.durationSeconds
    ).toBe(30);
    expect(
      readGenerateVideoClipboard(
        {
          ...payload,
          mago_engine: "happy_wan",
          resolution: "720p",
          durationInSeconds: 40
        },
        true
      ).form.durationSeconds
    ).toBe(40);
  });

  it("restores a HappyWan take's Ultra quality and its tags as @ tags", () => {
    expect(
      readGenerateVideoClipboard(
        {
          ...payload,
          mago_engine: "happy_wan",
          resolution: "720p",
          prompt: "Image 2 follows Image 1",
          prime: true
        },
        true
      ).form
    ).toMatchObject({
      model: "happy_wan",
      prompt: "@Image2 follows @Image1",
      isHappyWanPrimeSelected: true
    });
  });

  it.each([
    { mago_engine: "other" },
    { durationInSeconds: 6.5 },
    { durationInSeconds: 46 },
    { sources: [{ type: "motion_reference", asset_id: "wrong" }] }
  ])("rejects unsupported settings", (change) => {
    expect(() =>
      readGenerateVideoClipboard({ ...payload, ...change }, true)
    ).toThrow();
  });

  it("restores the clips of a take with reference audio, after its images", () => {
    const { form, sources } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "runmux_seedance_2_5",
        prompt: "@Image1 dances to @Audio1",
        sources: [
          { asset_id: "image-1", type: "reference_frame" },
          { asset_id: "clip-1", type: "reference_audio" }
        ]
      },
      false
    );

    expect(form.prompt).toBe("@Image1 dances to @Audio1");
    expect(sources).toEqual([
      { asset_id: "image-1", type: "reference_frame" },
      { asset_id: "clip-1", type: "reference_audio" }
    ]);
  });

  it("accepts 9 images and 10 clips in one clipboard", () => {
    const { sources } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "runmux_seedance_2_5",
        sources: [
          ...Array.from({ length: 9 }, (_, index) => ({
            asset_id: `image-${index}`,
            type: "reference_frame"
          })),
          ...Array.from({ length: 10 }, (_, index) => ({
            asset_id: `clip-${index}`,
            type: "reference_audio"
          }))
        ]
      },
      false
    );

    expect(sources).toHaveLength(19);
  });

  it("restores @AudioN tags in a MiniMax prompt copied from a rendered Render Track", () => {
    const { form, sources } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "minimax_h3_max",
        resolution: "768p",
        durationInSeconds: 5,
        prompt: "Image 1 sings Audio 1",
        sources: [
          { asset_id: "image-1", type: "reference_frame" },
          { asset_id: "clip-1", type: "reference_audio" }
        ]
      },
      false
    );

    expect(form.prompt).toBe("@Image1 sings @Audio1");
    expect(sources.map((source) => source.type)).toEqual([
      "reference_frame",
      "reference_audio"
    ]);
  });

  it("drops clips pasted with a first/last-frame engine", () => {
    const { sources } = readGenerateVideoClipboard(
      {
        ...payload,
        mago_engine: "runmux_seedance_2_5_fl2v",
        sources: [
          { asset_id: "frame-1", type: "first_frame" },
          { asset_id: "clip-1", type: "reference_audio" }
        ]
      },
      false
    );

    expect(sources).toEqual([{ asset_id: "frame-1", type: "first_frame" }]);
  });
});
