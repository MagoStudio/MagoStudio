import { LayerType } from "@schemas/layer";
import { createAsset } from "@tests/factories/asset";
import { createClip } from "@tests/factories/clip";
import { createLayer } from "@tests/factories/layer";
import { createProject } from "@tests/factories/project";
import { createShot } from "@tests/factories/shot";
import { describe, expect, it } from "vitest";

import { collectImageProjectResultClips } from "./collectImageProjectResultClips";

const clipCreatedAt = (id: string, createdAt: string) =>
  createClip({ id, asset: createAsset({ created_at: new Date(createdAt) }) });

describe("collectImageProjectResultClips", () => {
  it("returns every Img2Img clip of the project, newest first", () => {
    const project = createProject({
      timelines: [
        createShot({
          layers: [
            createLayer({
              type: LayerType.IMG2IMG,
              clips: [
                clipCreatedAt("oldest", "2026-11-01T10:00:00Z"),
                clipCreatedAt("newest", "2026-11-03T10:00:00Z")
              ]
            }),
            createLayer({
              type: LayerType.IMG2IMG,
              clips: [clipCreatedAt("middle", "2026-11-02T10:00:00Z")]
            })
          ]
        })
      ]
    });

    expect(
      collectImageProjectResultClips(project).map((clip) => clip.id)
    ).toEqual(["newest", "middle", "oldest"]);
  });

  it("ignores clips on render and image layers", () => {
    const project = createProject({
      timelines: [
        createShot({
          layers: [
            createLayer({
              type: LayerType.RENDER,
              clips: [clipCreatedAt("render", "2026-11-01T10:00:00Z")]
            }),
            createLayer({
              type: LayerType.IMAGE,
              clips: [clipCreatedAt("source", "2026-11-01T10:00:00Z")]
            })
          ]
        })
      ]
    });

    expect(collectImageProjectResultClips(project)).toEqual([]);
  });

  it("returns nothing for a project without timelines", () => {
    expect(
      collectImageProjectResultClips(createProject({ timelines: undefined }))
    ).toEqual([]);
  });
});
