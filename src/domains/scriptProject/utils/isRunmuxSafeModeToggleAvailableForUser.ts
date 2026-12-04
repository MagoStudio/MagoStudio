import { ShotRenderEngine } from "../constants";

import { isRunmuxSafeModeOptOutAvailableForUser } from "./isRunmuxSafeModeOptOutAvailableForUser";
import { isRunmuxSeedance2_5ShotRenderEngine } from "./isRunmuxSeedance2_5ShotRenderEngine";

export const isRunmuxSafeModeToggleAvailableForUser = ({
  isTeamMember,
  doesSubscriptionAllowUnsafe,
  shotEngine
}: {
  isTeamMember: boolean;
  doesSubscriptionAllowUnsafe: boolean;
  shotEngine: ShotRenderEngine;
}): boolean =>
  isRunmuxSafeModeOptOutAvailableForUser({
    isTeamMember,
    doesSubscriptionAllowUnsafe
  }) && isRunmuxSeedance2_5ShotRenderEngine(shotEngine);
