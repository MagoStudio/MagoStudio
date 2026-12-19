import { RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { listResolutionIdsSelectableForShotEngine } from "@domains/scriptProject/utils/listResolutionIdsSelectableForShotEngine";

import { buildRunmuxSeedance2_5FirstLastFrameModel } from "./buildRunmuxSeedance2_5TextToVideoModel";
import { VideoEngine } from "./types";

export const runmuxSeedance2_5Fl2vModel =
  buildRunmuxSeedance2_5FirstLastFrameModel({
    name: VideoEngine.runmux_seedance_2_5_fl2v,
    shotEngine: RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
    displayName: "Seedance 2.5 · First/Last frame",
    resolutionOptions: listResolutionIdsSelectableForShotEngine(
      RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE
    )
  });
