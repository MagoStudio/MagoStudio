import { ProjectCutSchema } from "@schemas/scriptProject";
import { ShortChatCard, ShortExport, ShortScene } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { listScenesShownWhileVideoIsRemade } from "./listScenesShownWhileVideoIsRemade";

const FIRST_TAKE_AT = "2026-12-22T10:00:00Z";
const VIDEO_AT = "2026-12-22T10:10:00Z";
const CHANGE_AT = "2026-12-22T10:20:00Z";
const NEW_TAKE_AT = "2026-12-22T10:30:00Z";

const buildScene = (number: number): ShortScene => ({
  number,
  timeline_id: `scene-${number}`,
  sequence_id: number,
  heading: null,
  url: `https://renders/scene-${number}.mp4`,
  poster_url: null,
  status: "ready",
  error: null,
  duration_s: null
});

const buildCutShots = (takeTimesByScene: string[][]) =>
  ProjectCutSchema.parse({
    project_id: "short",
    shots: takeTimesByScene.map((takeTimes, index) => ({
      timeline_id: `scene-${index + 1}`,
      shot_index: index,
      sequence_id: index + 1,
      versions: takeTimes.map((takeTime) => ({
        layer_id: `layer-${takeTime}`,
        asset_id: `take-${takeTime}`,
        ready: true,
        created_at: takeTime
      }))
    }))
  }).shots;

const VIDEO: ShortExport = {
  asset_id: "video",
  plan_id: null,
  variant: null,
  url: "https://renders/video.mp4",
  thumbnail_url: null,
  message_id: null,
  created_at: VIDEO_AT
};

const listStatuses = ({
  takeTimesByScene = [[FIRST_TAKE_AT], [FIRST_TAKE_AT]],
  shortExports = [VIDEO],
  cards = [],
  changeSentAt = CHANGE_AT,
  sceneNumbersApprovedForVideo = null
}: {
  takeTimesByScene?: string[][];
  shortExports?: ShortExport[];
  cards?: ShortChatCard[];
  changeSentAt?: string;
  sceneNumbersApprovedForVideo?: number[] | null;
} = {}) =>
  listScenesShownWhileVideoIsRemade({
    shortScenes: takeTimesByScene.map((_, index) => buildScene(index + 1)),
    cutShots: buildCutShots(takeTimesByScene),
    shortExports,
    chatMessages: [{ cards, created_at: changeSentAt }],
    sceneNumbersApprovedForVideo
  }).map((scene) => `${scene.number}:${scene.status}`);

describe("listScenesShownWhileVideoIsRemade", () => {
  it("never shows the takes of the previous video as ready", () => {
    expect(
      listStatuses({
        cards: [{ type: "asset", change: "edit_asset", token: "burger" }]
      })
    ).toEqual(["1:waiting", "2:waiting"]);
  });

  it("shows a scene as ready once its new take is finished", () => {
    expect(
      listStatuses({
        takeTimesByScene: [[FIRST_TAKE_AT, NEW_TAKE_AT], [FIRST_TAKE_AT]]
      })
    ).toEqual(["1:ready", "2:waiting"]);
  });

  it("keeps the scenes the user did not change when only scenes changed", () => {
    expect(
      listStatuses({
        cards: [
          { type: "scene", change: "reroll_scene", timeline_id: "scene-2" }
        ]
      })
    ).toEqual(["1:ready", "2:waiting"]);
  });

  it("ignores changes that are already in the previous video", () => {
    expect(
      listStatuses({
        cards: [
          { type: "scene", change: "reroll_scene", timeline_id: "scene-2" }
        ],
        changeSentAt: FIRST_TAKE_AT
      })
    ).toEqual(["1:waiting", "2:waiting"]);
  });

  it("leaves the first video of a short alone", () => {
    expect(listStatuses({ shortExports: [] })).toEqual(["1:ready", "2:ready"]);
  });

  it("shows every scene of the first video, whatever was approved", () => {
    expect(
      listStatuses({ shortExports: [], sceneNumbersApprovedForVideo: [2] })
    ).toEqual(["1:ready", "2:ready"]);
  });

  it("does not count a subtitles version as a new video", () => {
    expect(
      listStatuses({
        takeTimesByScene: [[NEW_TAKE_AT]],
        shortExports: [
          VIDEO,
          { ...VIDEO, variant: "look", created_at: "2026-12-22T11:00:00Z" }
        ]
      })
    ).toEqual(["1:ready"]);
  });

  it("shows only the scenes the user approved, as waiting", () => {
    expect(
      listStatuses({
        takeTimesByScene: [[FIRST_TAKE_AT], [FIRST_TAKE_AT], [FIRST_TAKE_AT]],
        cards: [
          { type: "scene", change: "reroll_scene", timeline_id: "scene-2" }
        ],
        sceneNumbersApprovedForVideo: [2, 3]
      })
    ).toEqual(["2:waiting", "3:waiting"]);
  });

  it("shows an approved scene as ready once its new take is finished", () => {
    expect(
      listStatuses({
        takeTimesByScene: [[FIRST_TAKE_AT], [FIRST_TAKE_AT, NEW_TAKE_AT]],
        sceneNumbersApprovedForVideo: [2]
      })
    ).toEqual(["2:ready"]);
  });
});
