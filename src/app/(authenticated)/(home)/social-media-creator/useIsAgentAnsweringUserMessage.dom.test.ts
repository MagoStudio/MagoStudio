import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useIsAgentAnsweringUserMessage } from "./useIsAgentAnsweringUserMessage";

const NOTHING_HAPPENS = {
  isUserMessageBeingSent: false,
  isAgentReplyPending: false,
  shortUpdatedAt: 1,
  hasLatestShortCheckFailed: false
};

const renderAnsweringHook = () =>
  renderHook((props) => useIsAgentAnsweringUserMessage(props), {
    initialProps: NOTHING_HAPPENS
  });

describe("useIsAgentAnsweringUserMessage", () => {
  it("is false while nobody has sent a message", () => {
    expect(renderAnsweringHook().result.current).toBe(false);
  });

  it("is true from the moment the message is sent until the short is fresh again", () => {
    const { result, rerender } = renderAnsweringHook();

    rerender({ ...NOTHING_HAPPENS, isUserMessageBeingSent: true });
    expect(result.current).toBe(true);

    rerender({ ...NOTHING_HAPPENS, isAgentReplyPending: true });
    expect(result.current).toBe(true);

    rerender(NOTHING_HAPPENS);
    expect(result.current).toBe(true);

    rerender({ ...NOTHING_HAPPENS, shortUpdatedAt: 2 });
    expect(result.current).toBe(false);
  });

  it("keeps waiting when the short was also refreshed during the reply", () => {
    const { result, rerender } = renderAnsweringHook();

    rerender({ ...NOTHING_HAPPENS, isAgentReplyPending: true });
    rerender({
      ...NOTHING_HAPPENS,
      isAgentReplyPending: true,
      shortUpdatedAt: 2
    });
    rerender({ ...NOTHING_HAPPENS, shortUpdatedAt: 2 });
    expect(result.current).toBe(true);

    rerender({ ...NOTHING_HAPPENS, shortUpdatedAt: 3 });
    expect(result.current).toBe(false);
  });

  it("is false again when the message could not be sent", () => {
    const { result, rerender } = renderAnsweringHook();

    rerender({ ...NOTHING_HAPPENS, isUserMessageBeingSent: true });
    rerender(NOTHING_HAPPENS);
    expect(result.current).toBe(false);
  });

  it("is false after the reply when the fresh short could not be loaded", () => {
    const { result, rerender } = renderAnsweringHook();

    rerender({ ...NOTHING_HAPPENS, isAgentReplyPending: true });
    rerender({ ...NOTHING_HAPPENS, hasLatestShortCheckFailed: true });
    expect(result.current).toBe(false);
  });
});
