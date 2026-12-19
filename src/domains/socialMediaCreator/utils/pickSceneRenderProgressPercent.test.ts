import { AssetStatus } from "@schemas/asset";
import { describe, expect, it } from "vitest";

import {
  pickSceneRenderProgressPercent,
  SceneRenderQueueItem
} from "./pickSceneRenderProgressPercent";

const buildQueueItem = (
  queueItem: Partial<SceneRenderQueueItem>
): SceneRenderQueueItem => ({
  timeline_id: "scene-1",
  status: AssetStatus.INPROGRESS,
  progress: 0,
  created_at: "2026-12-10T12:00:00Z",
  ...queueItem
});

describe("pickSceneRenderProgressPercent", () => {
  it("reads the progress of the scene's render", () => {
    expect(
      pickSceneRenderProgressPercent({
        sceneRenderQueueItems: [
          buildQueueItem({ progress: 67.9 }),
          buildQueueItem({ timeline_id: "scene-2", progress: 10 })
        ],
        timelineId: "scene-1"
      })
    ).toBe(67.9);
  });

  it("reads the newest render when the scene was rendered before", () => {
    expect(
      pickSceneRenderProgressPercent({
        sceneRenderQueueItems: [
          buildQueueItem({
            progress: 20,
            created_at: "2026-12-10T12:05:00Z"
          }),
          buildQueueItem({
            progress: 90,
            status: AssetStatus.PENDING,
            created_at: "2026-12-10T12:00:00Z"
          })
        ],
        timelineId: "scene-1"
      })
    ).toBe(20);
  });

  it("ignores renders that already finished or failed", () => {
    expect(
      pickSceneRenderProgressPercent({
        sceneRenderQueueItems: [
          buildQueueItem({ status: AssetStatus.FINISHED, progress: 100 }),
          buildQueueItem({ status: AssetStatus.ERROR, progress: 0 })
        ],
        timelineId: "scene-1"
      })
    ).toBeNull();
  });
});
