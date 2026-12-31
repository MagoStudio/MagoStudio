import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { touch, identity } = vi.hoisted(() => {
  const touchSession = vi.fn(async () => undefined);
  return {
    touch: touchSession,
    identity: { session: { touch: touchSession } as object | null }
  };
});

vi.mock("@platform/identity", () => ({
  useSession: () => ({ session: identity.session })
}));

import { SessionFocusTouch } from "./SessionFocusTouch";

beforeEach(() => {
  vi.useFakeTimers();
  touch.mockClear();
  identity.session = { touch };
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SessionFocusTouch", () => {
  it("touches the session when the window regains focus, at most every 5 seconds", () => {
    render(<SessionFocusTouch />);
    expect(touch).not.toHaveBeenCalled();

    fireEvent.focus(window);
    fireEvent.focus(window);
    expect(touch).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5_000);
    fireEvent.focus(window);
    expect(touch).toHaveBeenCalledTimes(2);
  });

  it("does nothing when signed out", () => {
    identity.session = null;
    render(<SessionFocusTouch />);
    fireEvent.focus(window);
    expect(touch).not.toHaveBeenCalled();
  });
});
