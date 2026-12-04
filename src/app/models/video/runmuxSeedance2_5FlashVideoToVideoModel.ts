import { RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { listResolutionIdsSelectableForShotEngine } from "@domains/scriptProject/utils/listResolutionIdsSelectableForShotEngine";

import { buildRunmuxSeedance2_5VideoToVideoModel } from "./buildRunmuxSeedance2_5VideoToVideoModel";
import { VideoEngine } from "./types";

export const runmuxSeedance2_5FlashVideoToVideoModel =
  buildRunmuxSeedance2_5VideoToVideoModel({
    name: VideoEngine.runmux_seedance_2_5_flash,
    shotEngine: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    displayName: "Seedance 2.5 Flash - vid2vid",
    resolutionOptions: listResolutionIdsSelectableForShotEngine(
      RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
    )
  });
