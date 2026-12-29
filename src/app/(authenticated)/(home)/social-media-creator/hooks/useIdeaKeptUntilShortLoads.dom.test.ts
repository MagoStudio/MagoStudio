import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useIdeaKeptUntilShortLoads } from "./useIdeaKeptUntilShortLoads";

const idea = {
  messageText: "A taxi stops for Mika",
  images: [],
  ideaSource: "own_idea" as const,
  trendTitle: null,
  lengthSeconds: null
};

type OpenShortLoadState = {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  hasShortFailedToLoad?: boolean;
};

const renderOnStartScreen = () =>
  renderHook(
    (openShortLoadState: OpenShortLoadState) =>
      useIdeaKeptUntilShortLoads({
        hasShortFailedToLoad: false,
        ...openShortLoadState
      }),
    {
      initialProps: {
        shortId: undefined,
        hasShortLoaded: false
      } as OpenShortLoadState
    }
  );

describe("useIdeaKeptUntilShortLoads", () => {
  it("keeps the idea while the created short opens and loads, then lets it go", () => {
    const { result, rerender } = renderOnStartScreen();

    act(() => result.current.startCreatingIdea(idea));
    act(() => result.current.keepIdeaUntilShortLoads("short-1"));
    expect(result.current.ideaBeingCreated).toEqual(idea);

    rerender({ shortId: "short-1", hasShortLoaded: false });
    expect(result.current.ideaBeingCreated).toEqual(idea);

    rerender({ shortId: "short-1", hasShortLoaded: true });
    expect(result.current.ideaBeingCreated).toBeNull();
  });

  it("keeps the idea while another short is still the open one", () => {
    const { result, rerender } = renderOnStartScreen();
    rerender({ shortId: "short-1", hasShortLoaded: true });

    act(() => result.current.startCreatingIdea(idea));
    act(() => result.current.keepIdeaUntilShortLoads("short-2"));

    expect(result.current.ideaBeingCreated).toEqual(idea);
  });

  it("lets the idea go when the created short fails to load", () => {
    const { result, rerender } = renderOnStartScreen();

    act(() => result.current.startCreatingIdea(idea));
    act(() => result.current.keepIdeaUntilShortLoads("short-1"));
    rerender({
      shortId: "short-1",
      hasShortLoaded: false,
      hasShortFailedToLoad: true
    });

    expect(result.current.ideaBeingCreated).toBeNull();
  });

  it("lets the idea go at once when the short could not be created", () => {
    const { result } = renderOnStartScreen();

    act(() => result.current.startCreatingIdea(idea));
    act(() => result.current.stopCreatingIdea());

    expect(result.current.ideaBeingCreated).toBeNull();
  });
});
