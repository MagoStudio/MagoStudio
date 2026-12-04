import { ScriptProjectResolutionId, ShotRenderEngine } from "../constants";

import { isRunmuxSeedance2_5FlashShotRenderEngine } from "./isRunmuxSeedance2_5FlashShotRenderEngine";

export const listResolutionIdsSelectableForShotEngine = (
  shotEngine: ShotRenderEngine
): [ScriptProjectResolutionId, ...ScriptProjectResolutionId[]] =>
  isRunmuxSeedance2_5FlashShotRenderEngine(shotEngine)
    ? ["480p", "720p"]
    : ["480p", "720p", "1080p"];
