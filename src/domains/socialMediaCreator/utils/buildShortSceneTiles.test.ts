import { AssetStatus } from "@schemas/asset";
import { CutShot, ProjectCutSchema } from "@schemas/scriptProject";
import { ShortRenderStatus, ShortScene } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { buildShortSceneTiles } from "./buildShortSceneTiles";

const buildShortScene = (
  sceneNumber: number,
  sceneRenderStatus: ShortRenderStatus,
  url: string | null = null
): ShortScene => ({
  number: sceneNumber,
  timeline_id: `scene-${sceneNumber}`,
  sequence_id: sceneNumber,
  heading: null,
  url,
  poster_url: null,
  status: sceneRenderStatus,
  error: null,
  duration_s: null
});

const CUT_SHOTS: CutShot[] = ProjectCutSchema.parse({
  project_id: "short",
  shots: [
    {
      timeline_id: "scene-1",
      shot_index: 0,
      sequence_id: 1,
      versions: [
        {
          layer_id: "l1",
          asset_id: "take-1",
          ready: true,
          url: "https://renders/take-1.mp4"
        }
      ]
    },
    {
      timeline_id: "scene-2",
      shot_index: 1,
      sequence_id: 2,
      versions: [{ layer_id: "l2", asset_id: "take-2", ready: false }]
    }
  ]
}).shots;

describe("buildShortSceneTiles", () => {
  it("hides a ready Scene's fallback clip while the first version is being dubbed", () => {
    const shot = CUT_SHOTS[0];
    expect(
      buildShortSceneTiles({
        shortScenes: [buildShortScene(1, "ready", "https://short/raw.mp4")],
        cutShots: [
          { ...shot, versions: [{ ...shot.versions[0], awaiting_dub: true }] }
        ],
        sceneRenderQueueItems: []
      })
    ).toMatchObject([
      {
        sceneRenderStatus: "rendering",
        sceneVideoUrl: null,
        posterUrl: null
      }
    ]);
  });

  it("plays a ready scene's finished take before the short sends its clip", () => {
    const sceneTiles = buildShortSceneTiles({
      shortScenes: [
        buildShortScene(2, "rendering"),
        buildShortScene(1, "ready")
      ],
      cutShots: CUT_SHOTS,
      sceneRenderQueueItems: [
        {
          timeline_id: "scene-2",
          status: AssetStatus.INPROGRESS,
          progress: 42,
          created_at: "2026-12-10T12:00:00Z"
        }
      ]
    });

    expect(sceneTiles).toEqual([
      {
        sceneNumber: 1,
        sceneRenderStatus: "ready",
        sceneVideoUrl: "https://renders/take-1.mp4",
        posterUrl: null,
        renderProgressPercent: null
      },
      {
        sceneNumber: 2,
        sceneRenderStatus: "rendering",
        sceneVideoUrl: null,
        posterUrl: null,
        renderProgressPercent: 42
      }
    ]);
  });

  it("falls back to the short's clip when the cut has no finished take", () => {
    const sceneTiles = buildShortSceneTiles({
      shortScenes: [buildShortScene(2, "ready", "https://short/scene-2.mp4")],
      cutShots: CUT_SHOTS,
      sceneRenderQueueItems: []
    });

    expect(sceneTiles[0].sceneVideoUrl).toBe("https://short/scene-2.mp4");
  });
});
