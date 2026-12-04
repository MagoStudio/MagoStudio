import { fireEvent } from "@testing-library/react";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { CutTimeline } from "./CutTimeline";

vi.mock("usehooks-ts", () => ({ useResizeObserver: () => ({ width: 100 }) }));
vi.mock("./CutTrack", () => ({
  CutTrack: () => <button>Download clip</button>
}));
vi.mock("./CutRuler", () => ({ CutRuler: () => null }));

describe("cut timeline scrubbing", () => {
  const setup = (children?: React.ReactNode) => {
    const onSeekToPercent = vi.fn();
    const screen = renderWithProviders(
      <CutTimeline
        clips={[]}
        totalDurationFrames={240}
        activeClipIndex={0}
        isCutPlaying={false}
        isEveryDurationSettled
        playheadRef={{ current: null }}
        onSeekToPercent={onSeekToPercent}
        onDownloadClip={vi.fn()}
      >
        {children}
      </CutTimeline>
    );
    const track = screen.getByTestId("script-project-cut-timeline")
      .firstElementChild as HTMLElement;
    vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 100
    } as DOMRect);
    return { ...screen, track, onSeekToPercent };
  };
  it("seeks throughout dragging, clamps the pointer, and stops after release", () => {
    const { track, onSeekToPercent } = setup();
    fireEvent(
      track,
      new MouseEvent("pointerdown", { bubbles: true, clientX: 20, button: 0 })
    );
    fireEvent(
      track,
      new MouseEvent("pointermove", { bubbles: true, clientX: 60 })
    );
    fireEvent(
      track,
      new MouseEvent("pointerup", { bubbles: true, clientX: 120 })
    );
    fireEvent(
      track,
      new MouseEvent("pointermove", { bubbles: true, clientX: 30 })
    );
    expect(onSeekToPercent.mock.calls).toEqual([[20], [60], [100]]);
  });
  it("does not scrub when pressing a clip action button", () => {
    const { getByRole, onSeekToPercent } = setup();
    fireEvent(
      getByRole("button", { name: "Download clip" }),
      new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 20 })
    );
    expect(onSeekToPercent).not.toHaveBeenCalled();
  });
  it("does not scrub when pressing inside an overlay portalled out of the track", () => {
    const { getByRole, onSeekToPercent } = setup(
      createPortal(<input aria-label="Overlay field" />, document.body)
    );
    fireEvent(
      getByRole("textbox", { name: "Overlay field" }),
      new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 20 })
    );
    expect(onSeekToPercent).not.toHaveBeenCalled();
  });
});
