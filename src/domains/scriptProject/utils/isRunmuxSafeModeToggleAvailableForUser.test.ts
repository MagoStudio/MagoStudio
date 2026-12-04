import { VideoEngine } from "@models/video/types";
import { describe, expect, test } from "vitest";

import {
  MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  ShotRenderEngine
} from "../constants";

import { isRunmuxSafeModeToggleAvailableForUser } from "./isRunmuxSafeModeToggleAvailableForUser";

const RUNMUX_SHOT_RENDER_ENGINES: ShotRenderEngine[] = [
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
];

describe("isRunmuxSafeModeToggleAvailableForUser", () => {
  test.each(RUNMUX_SHOT_RENDER_ENGINES)(
    "offers the toggle to a team member on %s",
    (shotEngine) => {
      expect(
        isRunmuxSafeModeToggleAvailableForUser({
          isTeamMember: true,
          doesSubscriptionAllowUnsafe: false,
          shotEngine
        })
      ).toBe(true);
    }
  );

  test.each(RUNMUX_SHOT_RENDER_ENGINES)(
    "offers the toggle to a user outside the team whose subscription allows unsafe on %s",
    (shotEngine) => {
      expect(
        isRunmuxSafeModeToggleAvailableForUser({
          isTeamMember: false,
          doesSubscriptionAllowUnsafe: true,
          shotEngine
        })
      ).toBe(true);
    }
  );

  test.each(RUNMUX_SHOT_RENDER_ENGINES)(
    "hides the toggle from a user outside the team whose subscription does not allow unsafe on %s",
    (shotEngine) => {
      expect(
        isRunmuxSafeModeToggleAvailableForUser({
          isTeamMember: false,
          doesSubscriptionAllowUnsafe: false,
          shotEngine
        })
      ).toBe(false);
    }
  );

  test.each<ShotRenderEngine>([
    VideoEngine.seedance_2_5,
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    VideoEngine.minimax_reference
  ])("hides the toggle on %s, which has no safe model", (shotEngine) => {
    expect(
      isRunmuxSafeModeToggleAvailableForUser({
        isTeamMember: true,
        doesSubscriptionAllowUnsafe: true,
        shotEngine
      })
    ).toBe(false);
  });
});
