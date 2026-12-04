import { Project } from "@schemas/project";

import {
  NON_TEAM_REPLACEMENT_BY_TEAM_ONLY_SHOT_RENDER_ENGINE,
  PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS,
  SCRIPT_TO_SHOTS_PROJECT_TYPE,
  ShotRenderEngine,
  TEAM_ONLY_SHOT_RENDER_ENGINES
} from "../constants";

import { doesProjectUseRetiredShotRenderEngine } from "./doesProjectUseRetiredShotRenderEngine";
import { findReplacementForRetiredShotRenderEngine } from "./findReplacementForRetiredShotRenderEngine";
import { isProjectSettingEnforcedForUser } from "./isProjectSettingEnforcedForUser";

export const buildScriptProjectSettingsCorrection = ({
  project,
  isTeamMember,
  doesSubscriptionAllowUnsafe
}: {
  project: Pick<Project, "type" | "settings"> | undefined;
  isTeamMember: boolean;
  doesSubscriptionAllowUnsafe: boolean;
}): Partial<Project["settings"]> | undefined => {
  if (project?.type !== SCRIPT_TO_SHOTS_PROJECT_TYPE) return undefined;

  const projectUsesTeamOnlyShotRenderEngine = TEAM_ONLY_SHOT_RENDER_ENGINES.has(
    project.settings.shot_engine as ShotRenderEngine
  );
  const shotEngineCorrection = doesProjectUseRetiredShotRenderEngine(project)
    ? {
        shot_engine: findReplacementForRetiredShotRenderEngine(
          project.settings.shot_engine
        )
      }
    : !isTeamMember && projectUsesTeamOnlyShotRenderEngine
      ? {
          shot_engine:
            NON_TEAM_REPLACEMENT_BY_TEAM_ONLY_SHOT_RENDER_ENGINE[
              project.settings
                .shot_engine as keyof typeof NON_TEAM_REPLACEMENT_BY_TEAM_ONLY_SHOT_RENDER_ENGINE
            ]
        }
      : {};

  const enforcedSettingKeys = Object.keys(
    PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS
  ) as (keyof typeof PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS)[];
  const enforcedSettingKeysToCorrect = enforcedSettingKeys.filter(
    (settingKey) =>
      isProjectSettingEnforcedForUser({
        settingKey,
        isTeamMember,
        doesSubscriptionAllowUnsafe
      }) &&
      project.settings[settingKey] !==
        PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS[settingKey]
  );
  const enforcedSettingsCorrection = Object.fromEntries(
    enforcedSettingKeysToCorrect.map((settingKey) => [
      settingKey,
      PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS[settingKey]
    ])
  );

  const correction = { ...shotEngineCorrection, ...enforcedSettingsCorrection };
  const hasAnythingToCorrect = Object.keys(correction).length > 0;
  return hasAnythingToCorrect ? correction : undefined;
};
