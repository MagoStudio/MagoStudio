import { VideoEngine } from "@models/video/types";
import { describe, expect, test } from "vitest";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  SELECTABLE_SHOT_RENDER_ENGINES
} from "../constants";

import { listShotRenderEnginesAvailableForUser } from "./listShotRenderEnginesAvailableForUser";

describe("listShotRenderEnginesAvailableForUser", () => {
  test("offers every selectable engine to a team member", () => {
    expect(
      listShotRenderEnginesAvailableForUser({
        isTeamMember: true,
        selectedShotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
      })
    ).toEqual([...SELECTABLE_SHOT_RENDER_ENGINES]);
  });

  test("never offers the Generate Video only first/last-frame engines, even to a team member", () => {
    const offered = listShotRenderEnginesAvailableForUser({
      isTeamMember: true,
      selectedShotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
    });

    expect(offered).not.toContain(RUNMUX_SEEDANCE_2_5_FL2V_SHOT_RENDER_ENGINE);
    expect(offered).not.toContain(
      RUNMUX_SEEDANCE_2_5_FLASH_FL2V_SHOT_RENDER_ENGINE
    );
  });

  test("never offers fal Seedance 2.5, even to a team member", () => {
    expect(
      listShotRenderEnginesAvailableForUser({
        isTeamMember: true,
        selectedShotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
      })
    ).not.toContain(VideoEngine.seedance_2_5);
  });

  test("offers the direct Runmux engines but not the Ark ones to a user outside the team", () => {
    expect(
      listShotRenderEnginesAvailableForUser({
        isTeamMember: false,
        selectedShotEngine: MINIMAX_H3_MAX_SHOT_RENDER_ENGINE
      })
    ).toEqual([
      MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
      RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
      RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
      HAPPY_WAN_SHOT_RENDER_ENGINE
    ]);
  });

  test("keeps an Ark engine the project already uses, so the dropdown still shows it", () => {
    const availableShotEngines = listShotRenderEnginesAvailableForUser({
      isTeamMember: false,
      selectedShotEngine: RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
    });

    expect(availableShotEngines).toContain(
      RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
    );
    expect(availableShotEngines).not.toContain(
      RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
    );
  });
});
