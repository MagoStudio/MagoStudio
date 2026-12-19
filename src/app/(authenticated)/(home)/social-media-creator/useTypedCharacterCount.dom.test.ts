import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTypedCharacterCount } from "./useTypedCharacterCount";

const TOTAL_CHARACTER_COUNT = 100;
const ENOUGH_TIME_TO_TYPE_EVERYTHING_MS = 5000;

describe("useTypedCharacterCount", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts empty and types the text out over time", () => {
    const { result } = renderHook(() =>
      useTypedCharacterCount({
        totalCharacterCount: TOTAL_CHARACTER_COUNT,
        isTextTypedLive: true
      })
    );
    expect(result.current.typedCharacterCount).toBe(0);

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current.typedCharacterCount).toBeGreaterThan(0);
    expect(result.current.typedCharacterCount).toBeLessThan(
      TOTAL_CHARACTER_COUNT
    );
    expect(result.current.isTypingDone).toBe(false);
  });

  it("stops at the end of the text", () => {
    const { result } = renderHook(() =>
      useTypedCharacterCount({
        totalCharacterCount: TOTAL_CHARACTER_COUNT,
        isTextTypedLive: true
      })
    );

    act(() => {
      vi.advanceTimersByTime(ENOUGH_TIME_TO_TYPE_EVERYTHING_MS);
    });

    expect(result.current.typedCharacterCount).toBe(TOTAL_CHARACTER_COUNT);
    expect(result.current.isTypingDone).toBe(true);
  });

  it("shows the whole text at once when it is not typed live", () => {
    const { result } = renderHook(() =>
      useTypedCharacterCount({
        totalCharacterCount: TOTAL_CHARACTER_COUNT,
        isTextTypedLive: false
      })
    );

    expect(result.current.typedCharacterCount).toBe(TOTAL_CHARACTER_COUNT);
    expect(result.current.isTypingDone).toBe(true);
  });
});
