import { ShortSchema } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { listKnownReportedShortRenderSettings } from "./listKnownReportedShortRenderSettings";

const parseReportedRenderSettings = (renderSettings: unknown) =>
  ShortSchema.shape.render_settings.parse(renderSettings);

describe("listKnownReportedShortRenderSettings", () => {
  it("sends nothing when the backend reports no render settings", () => {
    expect(listKnownReportedShortRenderSettings(undefined)).toEqual({});
  });

  it("sends an older 4:3 short's reported settings as they are, crop included", () => {
    expect(
      listKnownReportedShortRenderSettings(
        parseReportedRenderSettings({
          render_aspect: "4:3",
          render_resolution: "480p",
          crop_aspect: "9:16",
          final_resolution: "720p"
        })
      )
    ).toEqual({
      render_aspect: "4:3",
      render_resolution: "480p",
      crop_aspect: "9:16",
      final_resolution: "720p"
    });
  });

  it("keeps no crop and no upscale as null", () => {
    expect(
      listKnownReportedShortRenderSettings(
        parseReportedRenderSettings({
          render_aspect: "16:9",
          render_resolution: "720p",
          crop_aspect: null,
          final_resolution: null
        })
      )
    ).toEqual({
      render_aspect: "16:9",
      render_resolution: "720p",
      crop_aspect: null,
      final_resolution: null
    });
  });

  it("leaves out a value it does not know, so the backend keeps its own", () => {
    expect(
      listKnownReportedShortRenderSettings(
        parseReportedRenderSettings({
          render_aspect: "21:9",
          render_resolution: "720p",
          crop_aspect: "9:16",
          final_resolution: "720p"
        })
      )
    ).toEqual({
      render_resolution: "720p",
      crop_aspect: "9:16",
      final_resolution: "720p"
    });
  });
});
