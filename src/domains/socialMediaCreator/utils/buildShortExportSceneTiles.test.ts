import { CutShot, ProjectCutSchema } from "@schemas/scriptProject";
import { ShortScene } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { buildShortExportSceneTiles } from "./buildShortExportSceneTiles";

const FIRST_TAKE_AT = "2026-12-10T12:00:00Z";
const FIRST_EXPORT_AT = "2026-12-10T12:10:00Z";
const CHANGED_TAKE_AT = "2026-12-10T13:00:00Z";
const SECOND_EXPORT_AT = "2026-12-10T13:10:00Z";

const buildShortScene = (sceneNumber: number): ShortScene => ({
  number: sceneNumber,
  timeline_id: `scene-${sceneNumber}`,
  sequence_id: sceneNumber,
  heading: null,
  url: null,
  poster_url: null,
  status: "ready",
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
          asset_id: "take-1a",
          ready: true,
          url: "https://renders/take-1a.mp4",
          created_at: FIRST_TAKE_AT
        },
        {
          layer_id: "l2",
          asset_id: "take-1b",
          ready: true,
          url: "https://renders/take-1b.mp4",
          mixed_asset_id: "dub-1b",
          mixed_url: "https://renders/take-1b-voiced.mp4",
          created_at: CHANGED_TAKE_AT
        }
      ]
    },
    {
      timeline_id: "scene-2",
      shot_index: 1,
      sequence_id: 2,
      versions: [
        {
          layer_id: "l3",
          asset_id: "take-2a",
          ready: true,
          url: "https://renders/take-2a.mp4",
          created_at: FIRST_TAKE_AT
        }
      ]
    },
    {
      timeline_id: "scene-3",
      shot_index: 2,
      sequence_id: 3,
      versions: [
        {
          layer_id: "l4",
          asset_id: "take-3a",
          ready: true,
          url: "https://renders/take-3a.mp4",
          created_at: CHANGED_TAKE_AT
        }
      ]
    }
  ]
}).shots;

const SHORT_SCENES = [
  buildShortScene(1),
  buildShortScene(2),
  buildShortScene(3)
];

describe("buildShortExportSceneTiles", () => {
  it("skips a take that was still being dubbed when showing the export", () => {
    const shot = CUT_SHOTS[0];
    const tiles = buildShortExportSceneTiles({
      exportCreatedAt: SECOND_EXPORT_AT,
      shortScenes: SHORT_SCENES,
      cutShots: [
        {
          ...shot,
          versions: [
            shot.versions[0],
            { ...shot.versions[1], awaiting_dub: true }
          ]
        }
      ]
    });
    expect(tiles.map((tile) => tile.sceneVideoUrl)).toEqual([
      "https://renders/take-1a.mp4"
    ]);
  });

  it("shows the takes a video was combined from, not later changes", () => {
    expect(
      buildShortExportSceneTiles({
        exportCreatedAt: FIRST_EXPORT_AT,
        shortScenes: SHORT_SCENES,
        cutShots: CUT_SHOTS
      }).map(({ sceneNumber, sceneVideoUrl }) => [sceneNumber, sceneVideoUrl])
    ).toEqual([
      [1, "https://renders/take-1a.mp4"],
      [2, "https://renders/take-2a.mp4"]
    ]);
  });

  it("shows a changed take, voiced, under the video made after the change", () => {
    expect(
      buildShortExportSceneTiles({
        exportCreatedAt: SECOND_EXPORT_AT,
        shortScenes: SHORT_SCENES,
        cutShots: CUT_SHOTS
      }).map(({ sceneNumber, sceneVideoUrl }) => [sceneNumber, sceneVideoUrl])
    ).toEqual([
      [1, "https://renders/take-1b-voiced.mp4"],
      [2, "https://renders/take-2a.mp4"],
      [3, "https://renders/take-3a.mp4"]
    ]);
  });

  it("shows no tiles for a video with no known time", () => {
    expect(
      buildShortExportSceneTiles({
        exportCreatedAt: null,
        shortScenes: SHORT_SCENES,
        cutShots: CUT_SHOTS
      })
    ).toEqual([]);
  });
});
