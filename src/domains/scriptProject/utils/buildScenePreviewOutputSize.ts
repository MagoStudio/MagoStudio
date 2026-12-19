import { SCENE_PREVIEW_RESOLUTION_ID } from "../constants";

import { buildOutputSize, matchOutputSize } from "./buildOutputSize";

export const buildScenePreviewOutputSize = (
  projectOutputSize: [number, number]
): [number, number] =>
  buildOutputSize(
    matchOutputSize(projectOutputSize).aspectRatioId,
    SCENE_PREVIEW_RESOLUTION_ID
  );
