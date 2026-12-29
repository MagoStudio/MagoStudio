import { isRunmuxSeedance2_5ShotRenderEngine } from "@domains/scriptProject/utils/isRunmuxSeedance2_5ShotRenderEngine";

import { GenerateVideoModel } from "../constants";

export const isRunmuxSeedanceGenerateVideoModel = (
  model: GenerateVideoModel
): boolean =>
  model !== "minimax_h3_local" && isRunmuxSeedance2_5ShotRenderEngine(model);
