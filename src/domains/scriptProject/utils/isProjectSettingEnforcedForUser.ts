import {
  PROJECT_SETTING_KEYS_UNSAFE_PLAN_SUBSCRIBERS_MAY_OPT_OUT_OF,
  PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS
} from "../constants";

export const isProjectSettingEnforcedForUser = ({
  settingKey,
  isTeamMember,
  doesSubscriptionAllowUnsafe
}: {
  settingKey: keyof typeof PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS;
  isTeamMember: boolean;
  doesSubscriptionAllowUnsafe: boolean;
}): boolean =>
  !isTeamMember &&
  !(
    doesSubscriptionAllowUnsafe &&
    PROJECT_SETTING_KEYS_UNSAFE_PLAN_SUBSCRIBERS_MAY_OPT_OUT_OF.has(settingKey)
  );
