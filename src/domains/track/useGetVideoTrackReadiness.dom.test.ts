import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { shotTracks } = vi.hoisted(() => ({
  shotTracks: {
    videoTrack: undefined as unknown,
    isShotWithoutSourceVideoByDesign: false
  }
}));

vi.mock("@/domains/track/useFilteredAndSortedTracks", () => ({
  useFilteredAndSortedTracks: () => ({ data: shotTracks })
}));

import { useGetVideoTrackReadiness } from "./useGetVideoTrackReadiness";

describe("useGetVideoTrackReadiness", () => {
  beforeEach(() => {
    shotTracks.videoTrack = undefined;
    shotTracks.isShotWithoutSourceVideoByDesign = false;
  });

  it("does not wait for a source video in a Generate video shot", () => {
    shotTracks.isShotWithoutSourceVideoByDesign = true;

    const { result } = renderHook(() => useGetVideoTrackReadiness());

    expect(result.current).toEqual({
      isVideoAvailable: true,
      hasVideoAsset: false
    });
  });

  it("waits for the source video in any other shot", () => {
    const { result } = renderHook(() => useGetVideoTrackReadiness());

    expect(result.current).toEqual({
      isVideoAvailable: false,
      hasVideoAsset: false
    });
  });
});
