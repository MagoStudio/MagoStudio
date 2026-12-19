import { describe, expect, it } from "vitest";

import { DEFAULT_SHORT_RENDER_SETTINGS } from "./constants";

describe("DEFAULT_SHORT_RENDER_SETTINGS", () => {
  it("defaults to 9:16 at 480p, no crop, upscaled to 720p", () => {
    expect(DEFAULT_SHORT_RENDER_SETTINGS).toEqual({
      render_aspect: "9:16",
      render_resolution: "480p",
      crop_aspect: null,
      final_resolution: "720p"
    });
  });
});
