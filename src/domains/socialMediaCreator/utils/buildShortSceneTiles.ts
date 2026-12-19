import { CutShot } from "@schemas/scriptProject";
import { ShortRenderStatus, ShortScene } from "@schemas/short";

import { pickNewestFinishedSceneRender } from "./pickNewestFinishedSceneRender";
import {
  pickSceneRenderProgressPercent,
  SceneRenderQueueItem
} from "./pickSceneRenderProgressPercent";

export type ShortSceneTile = {
  sceneNumber: number;
  sceneRenderStatus: ShortRenderStatus;
  sceneVideoUrl: string | null;
  posterUrl: string | null;
  renderProgressPercent: number | null;
};

export const buildShortSceneTiles = ({
  shortScenes,
  cutShots,
  sceneRenderQueueItems
}: {
  shortScenes: ShortScene[];
  cutShots: CutShot[];
  sceneRenderQueueItems: SceneRenderQueueItem[];
}): ShortSceneTile[] =>
  shortScenes
    .toSorted((first, second) => first.number - second.number)
    .map((scene) => {
      const isSceneReady = scene.status === "ready";
      const isSceneRendering = scene.status === "rendering";
      const newestFinishedSceneRender = isSceneReady
        ? pickNewestFinishedSceneRender(
            cutShots.find(
              (cutShot) => cutShot.timeline_id === scene.timeline_id
            )
          )
        : null;
      return {
        sceneNumber: scene.number,
        sceneRenderStatus: scene.status,
        sceneVideoUrl:
          newestFinishedSceneRender?.sceneVideoUrl ?? scene.url ?? null,
        posterUrl:
          newestFinishedSceneRender?.posterUrl ?? scene.poster_url ?? null,
        renderProgressPercent: isSceneRendering
          ? pickSceneRenderProgressPercent({
              sceneRenderQueueItems,
              timelineId: scene.timeline_id
            })
          : null
      };
    });
