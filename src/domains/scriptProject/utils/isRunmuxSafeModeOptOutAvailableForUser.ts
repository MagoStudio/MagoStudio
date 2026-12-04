export const isRunmuxSafeModeOptOutAvailableForUser = ({
  isTeamMember,
  doesSubscriptionAllowUnsafe
}: {
  isTeamMember: boolean;
  doesSubscriptionAllowUnsafe: boolean;
}): boolean => isTeamMember || doesSubscriptionAllowUnsafe;
