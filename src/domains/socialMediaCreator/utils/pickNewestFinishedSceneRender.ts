import { CutShot } from "@schemas/scriptProject";

export type FinishedSceneRender = {
  sceneVideoUrl: string;
  posterUrl: string | null;
};

export const pickNewestFinishedSceneRender = (
  cutShot: CutShot | undefined
): FinishedSceneRender | null => {
  const newestFinishedVersion = cutShot?.versions.findLast(
    (version) => version.ready && (version.mixed_url ?? version.url)
  );
  const newestFinishedVideoUrl =
    newestFinishedVersion?.mixed_url ?? newestFinishedVersion?.url;
  if (!newestFinishedVersion || !newestFinishedVideoUrl) return null;
  return {
    sceneVideoUrl: newestFinishedVideoUrl,
    posterUrl: newestFinishedVersion.poster_url ?? null
  };
};
