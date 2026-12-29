import { isCutShotVersionAwaitingDub } from "@domains/scriptProject/utils/isCutShotVersionAwaitingDub";
import { resolveCutShotVideo } from "@domains/scriptProject/utils/resolveCutShotVideo";
import { CutShot } from "@schemas/scriptProject";
import { ShortScene } from "@schemas/short";

import type { ShortSceneTile } from "./buildShortSceneTiles";
import { pickNewestFinishedSceneRender } from "./pickNewestFinishedSceneRender";

export const resolveShortScenePreview = (
  scene: ShortScene,
  cutShots: CutShot[] | undefined
): Pick<
  ShortSceneTile,
  "sceneRenderStatus" | "sceneVideoUrl" | "posterUrl"
> => {
  const cutShot = cutShots?.find(
    (shot) => shot.timeline_id === scene.timeline_id
  );
  const finishedRender = pickNewestFinishedSceneRender(cutShot);
  if (finishedRender) return { sceneRenderStatus: "ready", ...finishedRender };
  if (
    !cutShots ||
    cutShot?.isSceneHiddenUntilDubLands ||
    cutShot?.versions.some(isCutShotVersionAwaitingDub)
  ) {
    return {
      sceneRenderStatus: "rendering",
      sceneVideoUrl: null,
      posterUrl: null
    };
  }
  const cutVideo = cutShot && resolveCutShotVideo(cutShot);
  return {
    sceneRenderStatus: "ready",
    sceneVideoUrl: cutVideo?.videoUrl ?? scene.url ?? null,
    posterUrl: cutVideo?.posterUrl ?? scene.poster_url ?? null
  };
};
