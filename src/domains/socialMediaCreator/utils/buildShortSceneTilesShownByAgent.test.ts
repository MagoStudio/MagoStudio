import { CutShot, ProjectCutSchema } from "@schemas/scriptProject";
import { ShortChatCard, ShortScene } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { buildShortSceneTilesShownByAgent } from "./buildShortSceneTilesShownByAgent";

const buildShortScene = (
  sceneNumber: number,
  overrides: Partial<ShortScene> = {}
): ShortScene => ({
  number: sceneNumber,
  timeline_id: `scene-${sceneNumber}`,
  sequence_id: sceneNumber,
  heading: null,
  url: `https://short/scene-${sceneNumber}.mp4`,
  poster_url: null,
  status: "ready",
  error: null,
  duration_s: null,
  ...overrides
});

const buildSceneCard = (
  sceneNumber: number,
  change = "show"
): ShortChatCard => ({
  type: "scene",
  change,
  timeline_id: `scene-${sceneNumber}`
});

const CUT_SHOTS_WITH_SCENE_1_BEING_MADE_AGAIN: CutShot[] =
  ProjectCutSchema.parse({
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
          },
          { layer_id: "l2", asset_id: "take-2", ready: false }
        ]
      }
    ]
  }).shots;

describe("buildShortSceneTilesShownByAgent", () => {
  it("hides the first version's video and poster until the cut serves its dub", () => {
    const shot = CUT_SHOTS_WITH_SCENE_1_BEING_MADE_AGAIN[0];
    const version = shot.versions[0];
    const showScene = (cutShot: CutShot) =>
      buildShortSceneTilesShownByAgent({
        cards: [buildSceneCard(1)],
        shortScenes: [
          buildShortScene(1, { poster_url: "https://short/raw.jpg" })
        ],
        cutShots: [cutShot]
      });

    expect(
      showScene({
        ...shot,
        versions: [
          {
            ...version,
            awaiting_dub: true,
            poster_url: "https://renders/raw.jpg"
          }
        ]
      })
    ).toMatchObject([
      {
        sceneRenderStatus: "rendering",
        sceneVideoUrl: null,
        posterUrl: null
      }
    ]);

    expect(
      showScene({
        ...shot,
        asset_id: version.asset_id,
        mixed_asset_id: "dub-1",
        url: "https://renders/dub.mp4",
        versions: [version]
      })
    ).toMatchObject([
      {
        sceneRenderStatus: "ready",
        sceneVideoUrl: "https://renders/dub.mp4"
      }
    ]);
  });

  it("plays each shown scene's video when the scene has no poster", () => {
    expect(
      buildShortSceneTilesShownByAgent({
        cards: [buildSceneCard(2), buildSceneCard(1), buildSceneCard(2)],
        shortScenes: [buildShortScene(1), buildShortScene(2)],
        cutShots: []
      })
    ).toEqual([
      {
        sceneNumber: 2,
        sceneRenderStatus: "ready",
        sceneVideoUrl: "https://short/scene-2.mp4",
        posterUrl: null,
        renderProgressPercent: null
      },
      {
        sceneNumber: 1,
        sceneRenderStatus: "ready",
        sceneVideoUrl: "https://short/scene-1.mp4",
        posterUrl: null,
        renderProgressPercent: null
      }
    ]);
  });

  it("keeps playing the newest finished take while the scene is made again", () => {
    expect(
      buildShortSceneTilesShownByAgent({
        cards: [buildSceneCard(1)],
        shortScenes: [buildShortScene(1, { status: "rendering" })],
        cutShots: CUT_SHOTS_WITH_SCENE_1_BEING_MADE_AGAIN
      })
    ).toMatchObject([
      {
        sceneRenderStatus: "ready",
        sceneVideoUrl: "https://renders/take-1.mp4"
      }
    ]);
  });

  it("shows no tile for a changed scene, a scene with nothing to show, or a scene that is gone", () => {
    expect(
      buildShortSceneTilesShownByAgent({
        cards: [
          buildSceneCard(1, "edit_scene"),
          buildSceneCard(2),
          buildSceneCard(3)
        ],
        shortScenes: [buildShortScene(1), buildShortScene(2, { url: null })],
        cutShots: []
      })
    ).toEqual([]);
  });
});
