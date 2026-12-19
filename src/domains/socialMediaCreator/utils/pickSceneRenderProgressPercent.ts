import { AssetStatus } from "@schemas/asset";

export type SceneRenderQueueItem = {
  timeline_id: string;
  status: AssetStatus;
  progress: number;
  created_at: string;
};

export const SCENE_RENDER_QUEUE_STATUSES_STILL_RUNNING: AssetStatus[] = [
  AssetStatus.PENDING,
  AssetStatus.INQUEUE,
  AssetStatus.INPROGRESS
];

export const pickSceneRenderProgressPercent = ({
  sceneRenderQueueItems,
  timelineId
}: {
  sceneRenderQueueItems: SceneRenderQueueItem[];
  timelineId: string;
}): number | null => {
  const newestRunningSceneRender = sceneRenderQueueItems
    .filter(
      (queueItem) =>
        queueItem.timeline_id === timelineId &&
        SCENE_RENDER_QUEUE_STATUSES_STILL_RUNNING.includes(queueItem.status)
    )
    .toSorted(
      (first, second) =>
        Date.parse(second.created_at) - Date.parse(first.created_at)
    )
    .at(0);
  return newestRunningSceneRender?.progress ?? null;
};
