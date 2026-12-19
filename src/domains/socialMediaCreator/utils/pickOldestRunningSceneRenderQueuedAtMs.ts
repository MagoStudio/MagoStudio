import {
  SCENE_RENDER_QUEUE_STATUSES_STILL_RUNNING,
  SceneRenderQueueItem
} from "./pickSceneRenderProgressPercent";

export const pickOldestRunningSceneRenderQueuedAtMs = (
  sceneRenderQueueItems: SceneRenderQueueItem[]
): number | null => {
  const runningSceneRenderQueuedAtTimesMs = sceneRenderQueueItems
    .filter((queueItem) =>
      SCENE_RENDER_QUEUE_STATUSES_STILL_RUNNING.includes(queueItem.status)
    )
    .map((queueItem) => Date.parse(queueItem.created_at))
    .filter((queuedAtMs) => !Number.isNaN(queuedAtMs));
  return runningSceneRenderQueuedAtTimesMs.length > 0
    ? Math.min(...runningSceneRenderQueuedAtTimesMs)
    : null;
};
