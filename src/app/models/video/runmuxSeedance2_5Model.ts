import { RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { listResolutionIdsSelectableForShotEngine } from "@domains/scriptProject/utils/listResolutionIdsSelectableForShotEngine";

import { buildRunmuxSeedance2_5TextToVideoModel } from "./buildRunmuxSeedance2_5TextToVideoModel";
import { VideoEngine } from "./types";

export const runmuxSeedance2_5Model = buildRunmuxSeedance2_5TextToVideoModel({
  name: VideoEngine.runmux_seedance_2_5,
  shotEngine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  displayName: "Seedance 2.5",
  resolutionOptions: listResolutionIdsSelectableForShotEngine(
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
  )
});
