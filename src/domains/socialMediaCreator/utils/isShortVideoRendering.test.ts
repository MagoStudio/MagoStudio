import { ShortPipeline, ShortScene } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { isShortVideoRendering } from "./isShortVideoRendering";

const buildPipeline = (
  pipeline: Pick<ShortPipeline, "stage" | "status">
): ShortPipeline => ({ plan_id: "plan", error: null, ...pipeline });

const buildScene = (status: ShortScene["status"]): ShortScene => ({
  number: 1,
  timeline_id: "timeline",
  sequence_id: 1,
  heading: null,
  url: null,
  poster_url: null,
  status,
  error: null,
  duration_s: null
});

describe("isShortVideoRendering", () => {
  it("is false while the scene prompts are written before Generate", () => {
    expect(
      isShortVideoRendering({
        shortPipeline: buildPipeline({ stage: "scenes", status: "running" }),
        shortScenes: [buildScene("waiting"), buildScene("ready")]
      })
    ).toBe(false);
  });

  it("is false while the run waits for Generate", () => {
    expect(
      isShortVideoRendering({
        shortPipeline: buildPipeline({
          stage: "scenes",
          status: "awaiting_approval"
        }),
        shortScenes: [buildScene("waiting")]
      })
    ).toBe(false);
  });

  it("is true once a scene renders", () => {
    expect(
      isShortVideoRendering({
        shortPipeline: buildPipeline({ stage: "scenes", status: "running" }),
        shortScenes: [buildScene("ready"), buildScene("rendering")]
      })
    ).toBe(true);
  });

  it("is true while the video is exported", () => {
    expect(
      isShortVideoRendering({
        shortPipeline: buildPipeline({ stage: "export", status: "running" }),
        shortScenes: [buildScene("ready")]
      })
    ).toBe(true);
  });

  it("is false once the run is done", () => {
    expect(
      isShortVideoRendering({
        shortPipeline: buildPipeline({ stage: "export", status: "done" }),
        shortScenes: [buildScene("ready")]
      })
    ).toBe(false);
  });
});
