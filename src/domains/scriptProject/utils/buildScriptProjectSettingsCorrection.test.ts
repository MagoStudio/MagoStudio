import { VideoEngine } from "@models/video/types";
import { Project } from "@schemas/project";
import { describe, expect, test } from "vitest";

import {
  RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
  SCRIPT_TO_SHOTS_PROJECT_TYPE
} from "../constants";

import { buildScriptProjectSettingsCorrection } from "./buildScriptProjectSettingsCorrection";

const scriptProjectWithSettings = (
  settings: Project["settings"]
): Pick<Project, "type" | "settings"> => ({
  type: SCRIPT_TO_SHOTS_PROJECT_TYPE,
  settings
});

const fullyEnforcedSettings = {
  shot_engine: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  safe_mode: true
};

describe("buildScriptProjectSettingsCorrection", () => {
  test("moves a fal Seedance 2.5 project to Runmux Seedance 2.5", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          shot_engine: VideoEngine.seedance_2_5
        }),
        isTeamMember: true,
        doesSubscriptionAllowUnsafe: false
      })
    ).toEqual({ shot_engine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE });
  });

  test("turns Safety on for a user outside the team", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          shot_engine: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
          safe_mode: false
        }),
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toEqual({ safe_mode: true });
  });

  test("corrects the engine and Safety in one patch", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          shot_engine: VideoEngine.seedance_2_5
        }),
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toEqual({
      shot_engine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
      safe_mode: true
    });
  });

  test("leaves the choice to turn Safety off alone when the subscription allows unsafe", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          ...fullyEnforcedSettings,
          safe_mode: false
        }),
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: true
      })
    ).toBeUndefined();
  });

  test("returns nothing when a non-team project is already correct", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings(fullyEnforcedSettings),
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toBeUndefined();
  });

  test("leaves a team member's choice to turn Safety off alone", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          shot_engine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE,
          safe_mode: false
        }),
        isTeamMember: true,
        doesSubscriptionAllowUnsafe: false
      })
    ).toBeUndefined();
  });

  test("moves a user outside the team off a team-only Ark engine", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          ...fullyEnforcedSettings,
          shot_engine: RUNMUX_ARK_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
        }),
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toEqual({ shot_engine: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE });
  });

  test("leaves a team member on a team-only Ark engine", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: scriptProjectWithSettings({
          ...fullyEnforcedSettings,
          shot_engine: RUNMUX_ARK_SEEDANCE_2_5_SHOT_RENDER_ENGINE
        }),
        isTeamMember: true,
        doesSubscriptionAllowUnsafe: false
      })
    ).toBeUndefined();
  });

  test("leaves a timeline project alone", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: { type: "timeline", settings: {} },
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toBeUndefined();
  });

  test("returns nothing before the project loads", () => {
    expect(
      buildScriptProjectSettingsCorrection({
        project: undefined,
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toBeUndefined();
  });
});
