import { ShortPipeline, ShortScene } from "@schemas/short";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useIsShortVideoBeingMade } from "./useIsShortVideoBeingMade";

type HookProps = Parameters<typeof useIsShortVideoBeingMade>[0];

const buildProps = ({
  shortId = "short-1",
  isSceneRenderApproving = false,
  stage = "scenes",
  status = "running",
  sceneStatuses = []
}: {
  shortId?: string;
  isSceneRenderApproving?: boolean;
  stage?: ShortPipeline["stage"];
  status?: ShortPipeline["status"];
  sceneStatuses?: ShortScene["status"][];
}): HookProps => ({
  shortId,
  isSceneRenderApproving,
  shortPipeline: { plan_id: "plan", error: null, stage, status },
  shortScenes: sceneStatuses.map((sceneStatus, sceneIndex) => ({
    number: sceneIndex + 1,
    timeline_id: `timeline-${sceneIndex + 1}`,
    sequence_id: sceneIndex + 1,
    heading: null,
    url: null,
    poster_url: null,
    status: sceneStatus,
    error: null,
    duration_s: null
  }))
});

const renderWithProps = (initialProps: HookProps) =>
  renderHook((props: HookProps) => useIsShortVideoBeingMade(props), {
    initialProps
  });

describe("useIsShortVideoBeingMade", () => {
  it("stays true from Generate until the video is combined, even when no scene renders", () => {
    const { result, rerender } = renderWithProps(
      buildProps({
        isSceneRenderApproving: true,
        status: "awaiting_approval",
        sceneStatuses: ["waiting", "waiting"]
      })
    );
    expect(result.current).toBe(true);
    rerender(buildProps({ sceneStatuses: ["waiting", "waiting"] }));
    expect(result.current).toBe(true);
    rerender(buildProps({ sceneStatuses: ["rendering", "ready"] }));
    expect(result.current).toBe(true);
    rerender(buildProps({ sceneStatuses: ["ready", "ready"] }));
    expect(result.current).toBe(true);
    rerender(
      buildProps({ stage: "export", sceneStatuses: ["ready", "ready"] })
    );
    expect(result.current).toBe(true);
    rerender(
      buildProps({
        stage: "export",
        status: "done",
        sceneStatuses: ["ready", "ready"]
      })
    );
    expect(result.current).toBe(false);
  });

  it("is false while the scene prompts are written before Generate", () => {
    const { result } = renderWithProps(
      buildProps({ sceneStatuses: ["waiting", "ready"] })
    );
    expect(result.current).toBe(false);
  });

  it("starts again from false for a change made after a finished video", () => {
    const { result, rerender } = renderWithProps(
      buildProps({ sceneStatuses: ["rendering"] })
    );
    rerender(
      buildProps({ stage: "export", status: "done", sceneStatuses: ["ready"] })
    );
    rerender(buildProps({ sceneStatuses: ["ready"] }));
    expect(result.current).toBe(false);
  });

  it("does not carry over to another short", () => {
    const { result, rerender } = renderWithProps(
      buildProps({ sceneStatuses: ["rendering"] })
    );
    rerender(buildProps({ shortId: "short-2", sceneStatuses: ["waiting"] }));
    expect(result.current).toBe(false);
  });
});
