import { describe, expect, test } from "vitest";

import { isRunmuxSafeModeOptOutAvailableForUser } from "./isRunmuxSafeModeOptOutAvailableForUser";

describe("isRunmuxSafeModeOptOutAvailableForUser", () => {
  test.each([
    { isTeamMember: true, doesSubscriptionAllowUnsafe: false, expected: true },
    { isTeamMember: false, doesSubscriptionAllowUnsafe: true, expected: true },
    { isTeamMember: true, doesSubscriptionAllowUnsafe: true, expected: true },
    { isTeamMember: false, doesSubscriptionAllowUnsafe: false, expected: false }
  ])(
    "team member $isTeamMember, subscription allows unsafe $doesSubscriptionAllowUnsafe → $expected",
    ({ isTeamMember, doesSubscriptionAllowUnsafe, expected }) => {
      expect(
        isRunmuxSafeModeOptOutAvailableForUser({
          isTeamMember,
          doesSubscriptionAllowUnsafe
        })
      ).toBe(expected);
    }
  );
});
