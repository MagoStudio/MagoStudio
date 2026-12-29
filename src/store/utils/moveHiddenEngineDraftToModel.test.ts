import { isSourceImage } from "@domains/renders/utils/isSourceImage";
import { extractDefaultVideoSettings } from "@models/video/extractDefaultVideoSettings";
import { happyWanVideoToVideoModel } from "@models/video/happyWanVideoToVideoModel";
import { magoV5_0_0RenderModel } from "@models/video/magoV5_0_0VideoModel";
import { minimaxH3LocalModel } from "@models/video/minimaxH3LocalModel";
import { topazPrecisionUpscalerRenderModel } from "@models/video/topazPrecisionUpscalerRenderModel";
import { VideoEngine } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { moveHiddenEngineDraftToModel } from "./moveHiddenEngineDraftToModel";

const HAPPY_WAN_DEFAULTS = extractDefaultVideoSettings(
  happyWanVideoToVideoModel
);

describe("moveHiddenEngineDraftToModel", () => {
  it("keeps the prompt the user wrote and drops Mago-only values", () => {
    const { values } = moveHiddenEngineDraftToModel(
      {
        selectedModelName: VideoEngine.V5_0_0,
        values: { prompt: "a watercolor city", cfg: 3 }
      },
      happyWanVideoToVideoModel
    );

    expect(values).toEqual({
      ...HAPPY_WAN_DEFAULTS,
      prompt: "a watercolor city"
    });
  });

  it("uses the new model's prompt when the draft holds the old default", () => {
    const { values } = moveHiddenEngineDraftToModel(
      {
        selectedModelName: VideoEngine.V5_0_0,
        values: extractDefaultVideoSettings(magoV5_0_0RenderModel)
      },
      happyWanVideoToVideoModel
    );

    expect(values).toEqual(HAPPY_WAN_DEFAULTS);
  });

  it.each(["key_frame", "style_reference"] as const)(
    "keeps a %s image as a reference image",
    (type) => {
      const { sources } = moveHiddenEngineDraftToModel(
        {
          selectedModelName: VideoEngine.V5_0_0,
          values: {},
          sources: [{ asset_id: "style", type, index: 0 }]
        },
        happyWanVideoToVideoModel
      );

      expect(sources).toEqual([{ asset_id: "style", type: "reference_frame" }]);
    }
  );

  it.each(["key_frame", "style_reference"] as const)(
    "sends the migrated %s as a reference in the default H3 request",
    (type) => {
      const { values, sources } = moveHiddenEngineDraftToModel(
        {
          selectedModelName: VideoEngine.V5_0_0,
          sources: [{ asset_id: "picture", type, index: 0 }]
        },
        minimaxH3LocalModel
      );
      const request = minimaxH3LocalModel.formatValuesForBackend!(values, {
        sources: sources.filter(isSourceImage),
        frameRange: [0, 120],
        fps: 24
      });

      expect(request.image_ids).toEqual(["picture"]);
      expect(request.vfx_edited_frame_id).toBeUndefined();
    }
  );

  it("drops the prompt and images on a model that takes neither", () => {
    const { values, sources } = moveHiddenEngineDraftToModel(
      {
        selectedModelName: VideoEngine.v1_0_0_upscaler,
        values: { prompt: "sharper" },
        sources: [{ asset_id: "style", type: "reference_frame" }]
      },
      topazPrecisionUpscalerRenderModel
    );

    expect(values.prompt).toBeUndefined();
    expect(sources).toEqual([]);
  });
});
