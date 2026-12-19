import { describe, expect, it } from "vitest";

import { DEFAULT_SHORT_RENDER_SETTINGS } from "../constants";

import { listShortRenderSettingsToSend } from "./listShortRenderSettingsToSend";

describe("listShortRenderSettingsToSend", () => {
  it("returns nothing when every option is at its default", () => {
    expect(
      listShortRenderSettingsToSend(DEFAULT_SHORT_RENDER_SETTINGS)
    ).toEqual({});
  });

  it("sends every option once one changes, so a 4:3 short keeps the crop it shows", () => {
    expect(
      listShortRenderSettingsToSend({
        ...DEFAULT_SHORT_RENDER_SETTINGS,
        render_aspect: "4:3"
      })
    ).toEqual({
      render_aspect: "4:3",
      render_resolution: "480p",
      crop_aspect: null,
      final_resolution: "720p"
    });
  });

  it("sends a crop and no upscale as chosen", () => {
    expect(
      listShortRenderSettingsToSend({
        ...DEFAULT_SHORT_RENDER_SETTINGS,
        crop_aspect: "9:16",
        final_resolution: null
      })
    ).toEqual({
      render_aspect: "9:16",
      render_resolution: "480p",
      crop_aspect: "9:16",
      final_resolution: null
    });
  });
});
