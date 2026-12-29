import { CutShot } from "@schemas/scriptProject";
import { ShortChatCard, ShortScene } from "@schemas/short";

import { ShortSceneTile } from "./buildShortSceneTiles";
import { resolveShortScenePreview } from "./resolveShortScenePreview";

export const buildShortSceneTilesShownByAgent = ({
  cards,
  shortScenes,
  cutShots
}: {
  cards: ShortChatCard[];
  shortScenes: ShortScene[];
  cutShots: CutShot[] | undefined;
}): ShortSceneTile[] => {
  const shownSceneTimelineIds = new Set(
    cards
      .filter((card) => card.type === "scene" && card.change === "show")
      .map((card) => card.timeline_id)
  );
  return [...shownSceneTimelineIds].flatMap((timelineId) => {
    const scene = shortScenes.find(
      (shortScene) => shortScene.timeline_id === timelineId
    );
    if (!scene) return [];
    const preview = resolveShortScenePreview(scene, cutShots);
    const hasNothingToShow =
      preview.sceneRenderStatus === "ready" &&
      !preview.sceneVideoUrl &&
      !preview.posterUrl;
    if (hasNothingToShow) return [];
    return [
      {
        sceneNumber: scene.number,
        ...preview,
        renderProgressPercent: null
      }
    ];
  });
};
