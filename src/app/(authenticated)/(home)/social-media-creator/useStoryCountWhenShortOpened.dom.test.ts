import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useStoryCountWhenShortOpened } from "./useStoryCountWhenShortOpened";

type HookProps = {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  storyCount: number;
};

const renderStoryCount = (initialProps: HookProps) =>
  renderHook((props: HookProps) => useStoryCountWhenShortOpened(props), {
    initialProps
  });

describe("useStoryCountWhenShortOpened", () => {
  it("knows nothing until the short has loaded", () => {
    const { result } = renderStoryCount({
      shortId: "short-1",
      hasShortLoaded: false,
      storyCount: 0
    });

    expect(result.current).toBeNull();
  });

  it("keeps the count the short opened with, so later stories count as new", () => {
    const { result, rerender } = renderStoryCount({
      shortId: "short-1",
      hasShortLoaded: true,
      storyCount: 0
    });

    rerender({ shortId: "short-1", hasShortLoaded: true, storyCount: 1 });

    expect(result.current).toBe(0);
  });

  it("starts again for another short", () => {
    const { result, rerender } = renderStoryCount({
      shortId: "short-1",
      hasShortLoaded: true,
      storyCount: 2
    });

    rerender({ shortId: "short-2", hasShortLoaded: true, storyCount: 1 });

    expect(result.current).toBe(1);
  });
});
