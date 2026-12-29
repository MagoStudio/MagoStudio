import { VideoModelDefinition } from "@models/video/types";

import { isBulkRenderingAvailableForModel } from "./isBulkRenderingAvailableForModel";

type BulkRenderingAudience = Parameters<
  typeof isBulkRenderingAvailableForModel
>[1];

export const isBulkRenderingAvailableForAnyModel = (
  models: VideoModelDefinition[],
  audience: BulkRenderingAudience
): boolean =>
  models.some((model) => isBulkRenderingAvailableForModel(model, audience));
