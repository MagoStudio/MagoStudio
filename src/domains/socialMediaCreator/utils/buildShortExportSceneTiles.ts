import { isCutShotVersionAwaitingDub } from "@domains/scriptProject/utils/isCutShotVersionAwaitingDub";
import { resolveCutShotVersionVideo } from "@domains/scriptProject/utils/resolveCutShotVersionVideo";
import { CutShot } from "@schemas/scriptProject";
import { ShortScene } from "@schemas/short";

import { ShortSceneTile } from "./buildShortSceneTiles";
import { parseTimestampMs } from "./parseTimestampMs";

export const buildShortExportSceneTiles = ({
  exportCreatedAt,
  shortScenes,
  cutShots
}: {
  exportCreatedAt: string | null;
  shortScenes: ShortScene[];
  cutShots: CutShot[];
}): ShortSceneTile[] => {
  const exportCreatedAtMs = parseTimestampMs(exportCreatedAt);
  if (exportCreatedAtMs === null) return [];
  return shortScenes
    .toSorted((first, second) => first.number - second.number)
    .flatMap((scene) => {
      const cutShot = cutShots.find(
        (shot) => shot.timeline_id === scene.timeline_id
      );
      if (!cutShot) return [];
      const takeUsedByExport = cutShot.versions.findLast((version) => {
        const versionCreatedAtMs = parseTimestampMs(version.created_at);
        return (
          version.ready &&
          !isCutShotVersionAwaitingDub(version) &&
          versionCreatedAtMs !== null &&
          versionCreatedAtMs <= exportCreatedAtMs
        );
      });
      if (!takeUsedByExport) return [];
      const { videoUrl, posterUrl } = resolveCutShotVersionVideo(
        cutShot,
        takeUsedByExport
      );
      return [
        {
          sceneNumber: scene.number,
          sceneRenderStatus: "ready",
          sceneVideoUrl: videoUrl,
          posterUrl,
          renderProgressPercent: null
        }
      ];
    });
};
