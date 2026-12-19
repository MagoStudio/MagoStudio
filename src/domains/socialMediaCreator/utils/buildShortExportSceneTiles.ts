import { CutShot } from "@schemas/scriptProject";
import { ShortScene } from "@schemas/short";

import { ShortSceneTile } from "./buildShortSceneTiles";

const parseTimestampMs = (timestamp: string | null | undefined) => {
  const timestampMs = Date.parse(timestamp ?? "");
  return Number.isNaN(timestampMs) ? null : timestampMs;
};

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
      const takeUsedByExport = cutShots
        .find((cutShot) => cutShot.timeline_id === scene.timeline_id)
        ?.versions.findLast((version) => {
          const versionCreatedAtMs = parseTimestampMs(version.created_at);
          return (
            version.ready &&
            versionCreatedAtMs !== null &&
            versionCreatedAtMs <= exportCreatedAtMs
          );
        });
      if (!takeUsedByExport) return [];
      return [
        {
          sceneNumber: scene.number,
          sceneRenderStatus: "ready",
          sceneVideoUrl:
            takeUsedByExport.mixed_url ?? takeUsedByExport.url ?? null,
          posterUrl: takeUsedByExport.poster_url ?? null,
          renderProgressPercent: null
        }
      ];
    });
};
