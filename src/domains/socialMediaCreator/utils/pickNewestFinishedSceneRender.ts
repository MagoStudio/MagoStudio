import { resolveCutShotVersionVideo } from "@domains/scriptProject/utils/resolveCutShotVersionVideo";
import { CutShot } from "@schemas/scriptProject";

export type FinishedSceneRender = {
  sceneVideoUrl: string;
  posterUrl: string | null;
};

export const pickNewestFinishedSceneRender = (
  cutShot: CutShot | undefined
): FinishedSceneRender | null => {
  if (!cutShot) return null;
  for (let index = cutShot.versions.length - 1; index >= 0; index--) {
    const version = cutShot.versions[index];
    if (!version.ready) continue;
    const { videoUrl, posterUrl } = resolveCutShotVersionVideo(
      cutShot,
      version
    );
    if (videoUrl) return { sceneVideoUrl: videoUrl, posterUrl };
  }
  return null;
};
