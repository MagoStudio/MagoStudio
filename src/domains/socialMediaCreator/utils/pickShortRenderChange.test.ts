import { describe, expect, it } from "vitest";

import {
  pickShortRenderChange,
  ShortRenderObservation
} from "./pickShortRenderChange";

const observe = (
  observation: Partial<ShortRenderObservation>
): ShortRenderObservation => ({
  shortId: "short-a",
  hasShortLoaded: true,
  isShortVideoBeingRendered: false,
  ...observation
});

describe("pickShortRenderChange", () => {
  it("sees a render start on the same loaded Short", () => {
    expect(
      pickShortRenderChange({
        previousObservation: observe({ isShortVideoBeingRendered: false }),
        currentObservation: observe({ isShortVideoBeingRendered: true })
      })
    ).toBe("renderStarted");
  });

  it("sees a render finish on the same loaded Short", () => {
    expect(
      pickShortRenderChange({
        previousObservation: observe({ isShortVideoBeingRendered: true }),
        currentObservation: observe({ isShortVideoBeingRendered: false })
      })
    ).toBe("renderFinished");
  });

  it("sees no change when the user switches to another Short", () => {
    expect(
      pickShortRenderChange({
        previousObservation: observe({ isShortVideoBeingRendered: true }),
        currentObservation: observe({
          shortId: "short-b",
          isShortVideoBeingRendered: false
        })
      })
    ).toBe("noRenderChange");
  });

  it("sees no change when a Short that is already rendering finishes loading", () => {
    expect(
      pickShortRenderChange({
        previousObservation: observe({
          hasShortLoaded: false,
          isShortVideoBeingRendered: false
        }),
        currentObservation: observe({ isShortVideoBeingRendered: true })
      })
    ).toBe("noRenderChange");
  });

  it("sees no change before any Short is open", () => {
    expect(
      pickShortRenderChange({
        previousObservation: observe({
          shortId: undefined,
          isShortVideoBeingRendered: true
        }),
        currentObservation: observe({
          shortId: undefined,
          isShortVideoBeingRendered: false
        })
      })
    ).toBe("noRenderChange");
  });
});
