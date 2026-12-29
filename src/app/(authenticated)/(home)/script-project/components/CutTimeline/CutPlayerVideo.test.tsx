import type { CutTimelineClip } from "@domains/scriptProject/utils/buildCutTimelineClips";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  playableVideoUrl: undefined as string | undefined,
  downloadState: undefined as string | undefined
}));
vi.mock("@domains/asset/useAssetDownloadPriority", () => ({
  useAssetDownloadState: () => mocks.downloadState
}));
vi.mock("@domains/asset/useCachedVideoPreview", () => ({
  useCachedVideoPreview: () => ({ playableVideoUrl: mocks.playableVideoUrl })
}));
import { CutPlayerVideo } from "./CutPlayerVideo";

const coldClip: CutTimelineClip = {
  assetId: "cold-video",
  versionAssetId: "cold-video",
  isClipRendering: false,
  videoUrl: "https://cdn.example/cold.mp4",
  isClipPlayable: true,
  sequenceId: 1,
  timelineId: "shot-1",
  shotIndex: 0,
  heading: null,
  posterUrl: null,
  doesClipHaveRender: true,
  hasClipRenderFailed: false,
  isClipDurationMeasured: false,
  durationFrames: 1,
  startFrame: 0
};

describe("cut playback during synchronization", () => {
  beforeEach(() => {
    mocks.playableVideoUrl = undefined;
    mocks.downloadState = undefined;
  });

  it("stops the spinner once the download has failed", () => {
    mocks.downloadState = "failed";

    render(
      <CutPlayerVideo
        clip={coldClip}
        isActive
        isClipPlaying={false}
        onPlay={vi.fn()}
        onEnded={vi.fn()}
        onError={vi.fn()}
        registerElement={vi.fn()}
      />
    );

    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("waits for the scheduled video before mounting and registering the player", () => {
    const register = vi.fn();
    const props = {
      clip: coldClip,
      isActive: true,
      isClipPlaying: false,
      onPlay: vi.fn(),
      onEnded: vi.fn(),
      onError: vi.fn(),
      registerElement: register
    };
    const { container, rerender } = render(<CutPlayerVideo {...props} />);
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
    mocks.playableVideoUrl = "blob:downloaded-video";
    rerender(<CutPlayerVideo {...props} />);
    expect(container.querySelector("video")?.getAttribute("src")).toBe(
      "blob:downloaded-video"
    );
    expect(register).toHaveBeenCalledWith(container.querySelector("video"));
  });
});
