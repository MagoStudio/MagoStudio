import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { describe, expect, it } from "vitest";

import { isRunmuxSeedanceGenerateVideoModel } from "./isRunmuxSeedanceGenerateVideoModel";

describe("isRunmuxSeedanceGenerateVideoModel", () => {
  it.each([
    RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
    RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE
  ] as const)("accepts %s", (model) => {
    expect(isRunmuxSeedanceGenerateVideoModel(model)).toBe(true);
  });

  it.each([
    "minimax_h3_local",
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    HAPPY_WAN_SHOT_RENDER_ENGINE
  ] as const)("rejects %s, which has no Safety", (model) => {
    expect(isRunmuxSeedanceGenerateVideoModel(model)).toBe(false);
  });
});
