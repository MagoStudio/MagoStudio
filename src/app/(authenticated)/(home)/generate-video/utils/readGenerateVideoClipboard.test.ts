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
      isSafetyOn: true
    });
    expect(sources.map((source) => source.asset_id)).toEqual(payload.image_ids);
    expect(
      readGenerateVideoClipboard({ ...payload, sources: [] }, true)
    ).toMatchObject({
      form: { isSafetyOn: false },
      sources: []
    });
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

  it.each([
    { mago_engine: "other" },
    { durationInSeconds: 6.5 },
    { durationInSeconds: 31 },
    { sources: [{ type: "motion_reference", asset_id: "wrong" }] }
  ])("rejects unsupported settings", (change) => {
    expect(() =>
      readGenerateVideoClipboard({ ...payload, ...change }, true)
    ).toThrow();
  });
});
