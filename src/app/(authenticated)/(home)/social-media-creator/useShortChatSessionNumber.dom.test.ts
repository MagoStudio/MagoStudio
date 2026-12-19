import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useShortChatSessionNumber } from "./useShortChatSessionNumber";

const renderWithShortId = (initialShortId: string | undefined) =>
  renderHook(
    ({ shortId }: { shortId: string | undefined }) =>
      useShortChatSessionNumber(shortId),
    { initialProps: { shortId: initialShortId } }
  );

describe("useShortChatSessionNumber", () => {
  it("keeps the session while the first idea becomes a short", () => {
    const { result, rerender } = renderWithShortId(undefined);
    const firstSessionNumber = result.current;
    rerender({ shortId: "short-1" });
    expect(result.current).toBe(firstSessionNumber);
  });

  it("starts a new session when a new project starts from an open short", () => {
    const { result, rerender } = renderWithShortId("short-1");
    const firstSessionNumber = result.current;
    rerender({ shortId: undefined });
    expect(result.current).not.toBe(firstSessionNumber);
  });

  it("starts a new session when another short opens", () => {
    const { result, rerender } = renderWithShortId("short-1");
    const firstSessionNumber = result.current;
    rerender({ shortId: "short-2" });
    expect(result.current).not.toBe(firstSessionNumber);
  });
});
