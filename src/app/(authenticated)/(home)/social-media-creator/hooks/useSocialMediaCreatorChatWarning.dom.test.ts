import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSocialMediaCreatorChatWarning } from "./useSocialMediaCreatorChatWarning";

const passTime = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

describe("useSocialMediaCreatorChatWarning", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("closes the warning by itself after 5 seconds", () => {
    const { result } = renderHook(() => useSocialMediaCreatorChatWarning());
    act(() => result.current.showChatWarning("Too many images"));

    passTime(4999);
    expect(result.current.chatWarningMessage).toBe("Too many images");

    passTime(1);
    expect(result.current.chatWarningMessage).toBeNull();
  });

  it("starts the 5 seconds again when the same warning is shown again", () => {
    const { result } = renderHook(() => useSocialMediaCreatorChatWarning());
    act(() => result.current.showChatWarning("Too many images"));
    passTime(4000);

    act(() => result.current.showChatWarning("Too many images"));
    passTime(4000);

    expect(result.current.chatWarningMessage).toBe("Too many images");
  });

  it("gives a warning shown after a closed one its full 5 seconds", () => {
    const { result } = renderHook(() => useSocialMediaCreatorChatWarning());
    act(() => result.current.showChatWarning("Too many images"));
    passTime(4000);
    act(() => result.current.closeChatWarning());
    expect(result.current.chatWarningMessage).toBeNull();

    act(() => result.current.showChatWarning("No microphone"));
    passTime(4000);

    expect(result.current.chatWarningMessage).toBe("No microphone");
  });
});
