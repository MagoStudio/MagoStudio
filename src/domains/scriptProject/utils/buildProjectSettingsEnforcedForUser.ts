import { PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS } from "../constants";

import { isProjectSettingEnforcedForUser } from "./isProjectSettingEnforcedForUser";

export const buildProjectSettingsEnforcedForUser = ({
  isTeamMember,
  doesSubscriptionAllowUnsafe
}: {
  isTeamMember: boolean;
  doesSubscriptionAllowUnsafe: boolean;
}): Partial<typeof PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS> =>
  Object.fromEntries(
    Object.entries(PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS).filter(
      ([settingKey]) =>
        isProjectSettingEnforcedForUser({
          settingKey:
            settingKey as keyof typeof PROJECT_SETTINGS_ENFORCED_FOR_NON_TEAM_MEMBERS,
          isTeamMember,
          doesSubscriptionAllowUnsafe
        })
    )
  );
