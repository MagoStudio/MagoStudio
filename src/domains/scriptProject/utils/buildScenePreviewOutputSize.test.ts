import { describe, expect, test } from "vitest";

import { SCRIPT_PROJECT_ASPECT_RATIOS } from "../constants";

import { buildOutputSize } from "./buildOutputSize";
import { buildScenePreviewOutputSize } from "./buildScenePreviewOutputSize";

const BACKEND_SIZE_SNAP_PX = 32;
const FREE_SCENE_PREVIEW_MAX_SHORT_EDGE_PX = 480;
const FREE_SCENE_PREVIEW_MAX_LONG_EDGE_PX = 864;

const snapUpToBackendStep = (edgePx: number) =>
  Math.ceil(edgePx / BACKEND_SIZE_SNAP_PX) * BACKEND_SIZE_SNAP_PX;

describe("buildScenePreviewOutputSize", () => {
  test.each(SCRIPT_PROJECT_ASPECT_RATIOS.map((ratio) => ratio.id))(
    "keeps the %s aspect at 480p",
    (aspectRatioId) => {
      const projectOutputSize = buildOutputSize(aspectRatioId, "1080p");

      expect(buildScenePreviewOutputSize(projectOutputSize)).toEqual(
        buildOutputSize(aspectRatioId, "480p")
      );
    }
  );

  test.each(SCRIPT_PROJECT_ASPECT_RATIOS.map((ratio) => ratio.id))(
    "delivers a %s size the backend renders for free",
    (aspectRatioId) => {
      const deliveredSize = buildScenePreviewOutputSize(
        buildOutputSize(aspectRatioId, "720p")
      ).map(snapUpToBackendStep);

      expect(Math.min(...deliveredSize)).toBeLessThanOrEqual(
        FREE_SCENE_PREVIEW_MAX_SHORT_EDGE_PX
      );
      expect(Math.max(...deliveredSize)).toBeLessThanOrEqual(
        FREE_SCENE_PREVIEW_MAX_LONG_EDGE_PX
      );
    }
  );

  test("is [856, 480] for a 16:9 project", () => {
    expect(buildScenePreviewOutputSize([1920, 1080])).toEqual([856, 480]);
  });
});
