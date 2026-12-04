import { useDoesSubscriptionAllowUnsafe } from "@domains/payment/useDoesSubscriptionAllowUnsafe";
import { useIsTeamMember } from "@hooks/userLocalStorage/useIsTeamMember";

import { isRunmuxSafeModeOptOutAvailableForUser } from "./utils/isRunmuxSafeModeOptOutAvailableForUser";

export const useIsRunmuxSafeModeOptOutAvailableForUser = (): boolean =>
  isRunmuxSafeModeOptOutAvailableForUser({
    isTeamMember: useIsTeamMember(),
    doesSubscriptionAllowUnsafe: useDoesSubscriptionAllowUnsafe()
  });
