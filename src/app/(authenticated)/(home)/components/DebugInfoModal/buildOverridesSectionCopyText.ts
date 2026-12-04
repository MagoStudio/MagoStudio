interface OverridesSectionData {
  subscriptionOverride: string | null;
  isLegacyUserOverride: boolean;
  createdAtOverride: string | null;
  forceNonTeamMemberOverride: boolean;
  mockOnboardingIncompleteOverride: boolean;
  forceOnboardingCompleteOverride: boolean;
  forceOnboardingEnabledOverride: boolean;
}

export function buildOverridesSectionCopyText(
  t: (key: string) => string,
  {
    subscriptionOverride,
    isLegacyUserOverride,
    createdAtOverride,
    forceNonTeamMemberOverride,
    mockOnboardingIncompleteOverride,
    forceOnboardingCompleteOverride,
    forceOnboardingEnabledOverride
  }: OverridesSectionData
): string {
  return [
    `## ${t("titles.dev_overrides.label")}`,
    `${t("titles.subscription_override.label")}: ${subscriptionOverride ?? "None"}`,
    `${t("titles.legacy_user_override.label")}: ${isLegacyUserOverride}`,
    `${t("titles.created_at_override.label")}: ${createdAtOverride ?? "None"}`,
    `${t("titles.force_non_team_member_override.label")}: ${forceNonTeamMemberOverride}`,
    `${t("titles.mock_onboarding_incomplete_override.label")}: ${mockOnboardingIncompleteOverride}`,
    `${t("titles.force_onboarding_complete_override.label")}: ${forceOnboardingCompleteOverride}`,
    `${t("titles.force_onboarding_enabled_override.label")}: ${forceOnboardingEnabledOverride}`
  ].join("\n");
}
