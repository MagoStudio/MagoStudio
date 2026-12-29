import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSceneNumbersApprovedForVideo } from "./useSceneNumbersApprovedForVideo";

const renderApprovedScenes = () =>
  renderHook(
    ({ shortId, isShortVideoBeingMade }) =>
      useSceneNumbersApprovedForVideo({ shortId, isShortVideoBeingMade }),
    { initialProps: { shortId: "short", isShortVideoBeingMade: false } }
  );

describe("useSceneNumbersApprovedForVideo", () => {
  it("knows no approved scenes before Generate is pressed", () => {
    const { result } = renderApprovedScenes();
    expect(result.current.sceneNumbersApprovedForVideo).toBeNull();
  });

  it("keeps the approved scenes until the video starts being made", () => {
    const { result } = renderApprovedScenes();
    act(() => result.current.rememberSceneNumbersApprovedForVideo([2, 3]));
    expect(result.current.sceneNumbersApprovedForVideo).toEqual([2, 3]);
  });

  it("keeps the approved scenes while the video is made", () => {
    const { result, rerender } = renderApprovedScenes();
    act(() => result.current.rememberSceneNumbersApprovedForVideo([2, 3]));
    rerender({ shortId: "short", isShortVideoBeingMade: true });
    expect(result.current.sceneNumbersApprovedForVideo).toEqual([2, 3]);
  });

  it("forgets the approved scenes once the video stops being made", () => {
    const { result, rerender } = renderApprovedScenes();
    act(() => result.current.rememberSceneNumbersApprovedForVideo([2]));
    rerender({ shortId: "short", isShortVideoBeingMade: true });
    rerender({ shortId: "short", isShortVideoBeingMade: false });
    expect(result.current.sceneNumbersApprovedForVideo).toBeNull();
    rerender({ shortId: "short", isShortVideoBeingMade: true });
    expect(result.current.sceneNumbersApprovedForVideo).toBeNull();
  });

  it("does not carry the approved scenes over to another short", () => {
    const { result, rerender } = renderApprovedScenes();
    act(() => result.current.rememberSceneNumbersApprovedForVideo([2]));
    rerender({ shortId: "other short", isShortVideoBeingMade: false });
    expect(result.current.sceneNumbersApprovedForVideo).toBeNull();
    rerender({ shortId: "short", isShortVideoBeingMade: false });
    expect(result.current.sceneNumbersApprovedForVideo).toBeNull();
  });

  it("ignores an empty list from the server", () => {
    const { result } = renderApprovedScenes();
    act(() => result.current.rememberSceneNumbersApprovedForVideo([]));
    expect(result.current.sceneNumbersApprovedForVideo).toBeNull();
  });
});
