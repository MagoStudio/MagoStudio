import { describe, expect, test } from "vitest";

import { buildProjectSettingsEnforcedForUser } from "./buildProjectSettingsEnforcedForUser";

describe("buildProjectSettingsEnforcedForUser", () => {
  test("enforces Safety for a user outside the team whose subscription does not allow unsafe", () => {
    expect(
      buildProjectSettingsEnforcedForUser({
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: false
      })
    ).toEqual({ safe_mode: true });
  });

  test("leaves Safety unenforced for a user outside the team whose subscription allows unsafe", () => {
    expect(
      buildProjectSettingsEnforcedForUser({
        isTeamMember: false,
        doesSubscriptionAllowUnsafe: true
      })
    ).toEqual({});
  });

  test("enforces nothing for a team member", () => {
    expect(
      buildProjectSettingsEnforcedForUser({
        isTeamMember: true,
        doesSubscriptionAllowUnsafe: false
      })
    ).toEqual({});
  });
});
