import { AssetStatus } from "@schemas/asset";
import { describe, expect, it } from "vitest";

import { pickOldestRunningSceneRenderQueuedAtMs } from "./pickOldestRunningSceneRenderQueuedAtMs";
import { SceneRenderQueueItem } from "./pickSceneRenderProgressPercent";

const buildQueueItem = (
  queueItem: Partial<SceneRenderQueueItem>
): SceneRenderQueueItem => ({
  timeline_id: "scene-1",
  status: AssetStatus.INPROGRESS,
  progress: 0,
  created_at: "2026-12-10T12:00:00Z",
  ...queueItem
});

describe("pickOldestRunningSceneRenderQueuedAtMs", () => {
  it("reads when the oldest running Scene render was queued", () => {
    expect(
      pickOldestRunningSceneRenderQueuedAtMs([
        buildQueueItem({ created_at: "2026-12-10T12:03:00Z" }),
        buildQueueItem({
          status: AssetStatus.INQUEUE,
          created_at: "2026-12-10T12:01:00Z"
        })
      ])
    ).toBe(Date.parse("2026-12-10T12:01:00Z"));
  });

  it("ignores Scene renders that already ended", () => {
    expect(
      pickOldestRunningSceneRenderQueuedAtMs([
        buildQueueItem({
          status: AssetStatus.FINISHED,
          created_at: "2026-12-09T08:00:00Z"
        }),
        buildQueueItem({ created_at: "2026-12-10T12:03:00Z" })
      ])
    ).toBe(Date.parse("2026-12-10T12:03:00Z"));
  });

  it("has no time when no Scene render is running", () => {
    expect(pickOldestRunningSceneRenderQueuedAtMs([])).toBeNull();
  });
});
