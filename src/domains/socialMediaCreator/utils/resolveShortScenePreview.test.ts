import { ProjectCutSchema } from "@schemas/scriptProject";
import { ShortScene } from "@schemas/short";
import { expect, it } from "vitest";

import { resolveShortScenePreview } from "./resolveShortScenePreview";

const scene: ShortScene = {
  timeline_id: "scene",
  number: 1,
  sequence_id: 1,
  heading: null,
  status: "ready",
  url: "https://short/raw.mp4",
  poster_url: "https://short/raw.jpg",
  error: null,
  duration_s: null
};

const shot = ProjectCutSchema.parse({
  project_id: "short",
  shots: [
    {
      timeline_id: "scene",
      shot_index: 0,
      sequence_id: 1,
      asset_id: "take",
      mixed_asset_id: "dub",
      url: "https://short/dub.mp4"
    }
  ]
}).shots[0];

it("uses the cut's dubbed video when the version list is absent", () => {
  expect(resolveShortScenePreview(scene, [shot]).sceneVideoUrl).toBe(shot.url);
});

it("waits for the cut before using a Story clip as a fallback", () => {
  expect(resolveShortScenePreview(scene, undefined)).toEqual({
    sceneRenderStatus: "rendering",
    sceneVideoUrl: null,
    posterUrl: null
  });
  expect(resolveShortScenePreview(scene, [])).toEqual({
    sceneRenderStatus: "ready",
    sceneVideoUrl: scene.url,
    posterUrl: scene.poster_url
  });
});

it("does not fall back to the raw Scene for a hidden cut", () => {
  expect(
    resolveShortScenePreview(scene, [
      {
        ...shot,
        isSceneHiddenUntilDubLands: true
      }
    ])
  ).toEqual({
    sceneRenderStatus: "rendering",
    sceneVideoUrl: null,
    posterUrl: null
  });
});
