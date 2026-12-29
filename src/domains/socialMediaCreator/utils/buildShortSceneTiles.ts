import { CutShot } from "@schemas/scriptProject";
import { ShortRenderStatus, ShortScene } from "@schemas/short";

import {
  pickSceneRenderProgressPercent,
  SceneRenderQueueItem
} from "./pickSceneRenderProgressPercent";
import { resolveShortScenePreview } from "./resolveShortScenePreview";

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
  cutShots: CutShot[] | undefined;
  sceneRenderQueueItems: SceneRenderQueueItem[];
}): ShortSceneTile[] =>
  shortScenes
    .toSorted((first, second) => first.number - second.number)
    .map((scene) => {
      const preview =
        scene.status === "ready"
          ? resolveShortScenePreview(scene, cutShots)
          : {
              sceneRenderStatus: scene.status,
              sceneVideoUrl: null,
              posterUrl: null
            };
      return {
        sceneNumber: scene.number,
        ...preview,
        renderProgressPercent:
          preview.sceneRenderStatus === "rendering"
            ? pickSceneRenderProgressPercent({
                sceneRenderQueueItems,
                timelineId: scene.timeline_id
              })
            : null
      };
    });
