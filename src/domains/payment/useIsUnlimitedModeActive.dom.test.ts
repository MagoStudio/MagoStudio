import { RelaxedModeType, SubscriptionStatus } from "@schemas/balance";
import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useIsUnlimitedModeActive } from "./useIsUnlimitedModeActive";

const mocks = vi.hoisted(() => ({ useBalance: vi.fn() }));

vi.mock("@domains/payment/useBalance", () => ({
  useBalance: mocks.useBalance
}));
vi.mock("@hooks/userLocalStorage", () => ({
  useUserLocalStorage: () => [true, vi.fn(), true]
}));

it.each(Object.values(RelaxedModeType))(
  "uses Credits even when an eligible %s subscriber previously enabled the mode",
  (relaxedModeType) => {
    mocks.useBalance.mockReturnValue({
      data: {
        latest_subscription: {
          id: "subscription",
          status: SubscriptionStatus.ACTIVE,
          current_period_end: Date.now() / 1000 + 86_400,
          features: { relaxed_mode_type: relaxedModeType }
        }
      }
    });

    const { result } = renderHook(useIsUnlimitedModeActive);
    expect(result.current.isUnlimitedModeActive).toBe(false);
  }
);
