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

import { isRunmuxSafeModeLockedOnForUser } from "./isRunmuxSafeModeLockedOnForUser";

const RUNMUX_SHOT_RENDER_ENGINES: ShotRenderEngine[] = [
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
];

describe("isRunmuxSafeModeLockedOnForUser", () => {
  test.each(RUNMUX_SHOT_RENDER_ENGINES)(
    "locks Safety on for a user outside the team whose subscription does not allow unsafe on %s",
    (shotEngine) => {
      expect(
        isRunmuxSafeModeLockedOnForUser({
          isTeamMember: false,
          doesSubscriptionAllowUnsafe: false,
          shotEngine
        })
      ).toBe(true);
    }
  );

  test.each(RUNMUX_SHOT_RENDER_ENGINES)(
    "leaves Safety unlocked for a team member on %s",
    (shotEngine) => {
      expect(
        isRunmuxSafeModeLockedOnForUser({
          isTeamMember: true,
          doesSubscriptionAllowUnsafe: false,
          shotEngine
        })
      ).toBe(false);
    }
  );

  test.each(RUNMUX_SHOT_RENDER_ENGINES)(
    "leaves Safety unlocked for a user whose subscription allows unsafe on %s",
    (shotEngine) => {
      expect(
        isRunmuxSafeModeLockedOnForUser({
          isTeamMember: false,
          doesSubscriptionAllowUnsafe: true,
          shotEngine
        })
      ).toBe(false);
    }
  );

  test.each<ShotRenderEngine>([
    VideoEngine.seedance_2_5,
    MINIMAX_H3_MAX_SHOT_RENDER_ENGINE,
    VideoEngine.minimax_reference
  ])("shows no locked Safety on %s, which has no safe model", (shotEngine) => {
    expect(
      isRunmuxSafeModeLockedOnForUser({
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false,
        shotEngine
      })
    ).toBe(false);
  });
});
