import { describe, expect, it } from "vitest";

import { isCopiedRenderSettingsFromProjectType } from "./isCopiedRenderSettingsFromProjectType";

describe("isCopiedRenderSettingsFromProjectType", () => {
  it("accepts settings copied from the same project type", () => {
    expect(
      isCopiedRenderSettingsFromProjectType(
        { mago_engine: "runmux_seedance_2_5", projectType: "text_to_video" },
        "text_to_video"
      )
    ).toBe(true);
  });

  it("refuses settings copied from another project type", () => {
    expect(
      isCopiedRenderSettingsFromProjectType(
        { mago_engine: "runmux_seedance_2_5", projectType: "text_to_video" },
        "timeline"
      )
    ).toBe(false);
  });

  it("treats settings copied before the stamp existed as Video to Video ones", () => {
    expect(
      isCopiedRenderSettingsFromProjectType(
        { mago_engine: "v9.1.0" },
        "timeline"
      )
    ).toBe(true);
    expect(
      isCopiedRenderSettingsFromProjectType(
        { mago_engine: "v9.1.0" },
        "text_to_video"
      )
    ).toBe(false);
  });

  it("reads an unstamped text-to-video engine as Text to Video settings, so it never lands in Video to Video", () => {
    const unstampedTextToVideoSettings = {
      mago_engine: "runmux_seedance_2_5_flash"
    };
    expect(
      isCopiedRenderSettingsFromProjectType(
        unstampedTextToVideoSettings,
        "timeline"
      )
    ).toBe(false);
    expect(
      isCopiedRenderSettingsFromProjectType(
        unstampedTextToVideoSettings,
        "text_to_video"
      )
    ).toBe(true);
  });

  it.each(["text-to-video", "future_type", 3])(
    "refuses a stamp it cannot read (%s) everywhere",
    (unreadableStamp) => {
      const settings = { mago_engine: "v9.1.0", projectType: unreadableStamp };
      expect(isCopiedRenderSettingsFromProjectType(settings, "timeline")).toBe(
        false
      );
      expect(
        isCopiedRenderSettingsFromProjectType(settings, "text_to_video")
      ).toBe(false);
    }
  );

  it.each([undefined, null, "5", [], 5])(
    "refuses a payload that is not settings (%s)",
    (notSettings) => {
      expect(
        isCopiedRenderSettingsFromProjectType(notSettings, "timeline")
      ).toBe(false);
    }
  );
});
