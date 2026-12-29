import { CutShot, ProjectCutSchema } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { pickNewestFinishedSceneRender } from "./pickNewestFinishedSceneRender";

const buildCutShot = (versions: Record<string, unknown>[]): CutShot =>
  ProjectCutSchema.parse({
    project_id: "short",
    shots: [{ timeline_id: "scene-1", shot_index: 0, sequence_id: 1, versions }]
  }).shots[0];

describe("pickNewestFinishedSceneRender", () => {
  it("keeps the previous finished take while the newest is being dubbed", () => {
    const cutShot = buildCutShot([
      {
        layer_id: "l1",
        asset_id: "take-1",
        ready: true,
        url: "https://renders/take-1.mp4"
      },
      {
        layer_id: "l2",
        asset_id: "take-2",
        ready: true,
        awaiting_dub: true,
        url: "https://renders/take-2.mp4",
        poster_url: "https://renders/take-2.jpg"
      }
    ]);

    expect(pickNewestFinishedSceneRender(cutShot)).toEqual({
      sceneVideoUrl: "https://renders/take-1.mp4",
      posterUrl: null
    });
  });

  it("prefers the take with the voice mixed in when it has one", () => {
    const cutShot = buildCutShot([
      {
        layer_id: "l1",
        asset_id: "take-1",
        ready: true,
        url: "https://renders/take-1.mp4",
        mixed_asset_id: "dub-1",
        mixed_url: "https://renders/take-1-voiced.mp4"
      }
    ]);

    expect(pickNewestFinishedSceneRender(cutShot)?.sceneVideoUrl).toBe(
      "https://renders/take-1-voiced.mp4"
    );
  });

  it("skips a take that is still rendering", () => {
    const cutShot = buildCutShot([
      {
        layer_id: "l1",
        asset_id: "take-1",
        ready: true,
        url: "https://renders/take-1.mp4"
      },
      { layer_id: "l2", asset_id: "take-2", ready: false, url: null }
    ]);

    expect(pickNewestFinishedSceneRender(cutShot)?.sceneVideoUrl).toBe(
      "https://renders/take-1.mp4"
    );
  });

  it("finds nothing for a scene with no finished take", () => {
    expect(
      pickNewestFinishedSceneRender(
        buildCutShot([{ layer_id: "l1", asset_id: "take-1", ready: false }])
      )
    ).toBeNull();
    expect(pickNewestFinishedSceneRender(undefined)).toBeNull();
  });
});
