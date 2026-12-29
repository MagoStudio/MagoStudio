import { CutShot } from "@schemas/scriptProject";
import { ShortChatMessage, ShortExport, ShortScene } from "@schemas/short";

import { parseTimestampMs } from "./parseTimestampMs";

const CARD_CHANGES_THAT_REMAKE_NO_SCENE = ["show", "restore_scene_take"];

type ChangeMessage = Pick<ShortChatMessage, "cards" | "created_at">;

const listTimelineIdsOfOnlyScenesChanged = (
  chatMessages: ChangeMessage[],
  previousVideoCreatedAtMs: number
): string[] | null => {
  const changeCards = chatMessages
    .filter((message) => {
      const messageCreatedAtMs = parseTimestampMs(message.created_at);
      return (
        messageCreatedAtMs === null ||
        messageCreatedAtMs > previousVideoCreatedAtMs
      );
    })
    .flatMap((message) => message.cards ?? [])
    .filter((card) => !CARD_CHANGES_THAT_REMAKE_NO_SCENE.includes(card.change));
  const areOnlyScenesChanged =
    changeCards.length > 0 &&
    changeCards.every((card) => card.type === "scene");
  if (!areOnlyScenesChanged) return null;
  return changeCards.flatMap((card) => card.timeline_id ?? []);
};

export const listScenesShownWhileVideoIsRemade = ({
  shortScenes,
  cutShots,
  shortExports,
  chatMessages,
  sceneNumbersApprovedForVideo
}: {
  shortScenes: ShortScene[];
  cutShots: CutShot[];
  shortExports: ShortExport[];
  chatMessages: ChangeMessage[];
  sceneNumbersApprovedForVideo: number[] | null;
}): ShortScene[] => {
  const videoCreatedAtTimesMs = shortExports
    .filter((shortExport) => shortExport.variant !== "look")
    .flatMap((shortExport) => parseTimestampMs(shortExport.created_at) ?? []);
  if (videoCreatedAtTimesMs.length === 0) return shortScenes;
  const scenesBeingRemade =
    sceneNumbersApprovedForVideo === null
      ? shortScenes
      : shortScenes.filter((scene) =>
          sceneNumbersApprovedForVideo.includes(scene.number)
        );
  const previousVideoCreatedAtMs = Math.max(...videoCreatedAtTimesMs);
  const timelineIdsOfOnlyScenesChanged =
    sceneNumbersApprovedForVideo === null
      ? listTimelineIdsOfOnlyScenesChanged(
          chatMessages,
          previousVideoCreatedAtMs
        )
      : null;
  return scenesBeingRemade.map((scene) => {
    const isSceneKeptAsItIs =
      timelineIdsOfOnlyScenesChanged !== null &&
      !timelineIdsOfOnlyScenesChanged.includes(scene.timeline_id);
    if (scene.status !== "ready" || isSceneKeptAsItIs) return scene;
    const newestFinishedTakeCreatedAtMs = parseTimestampMs(
      cutShots
        .find((cutShot) => cutShot.timeline_id === scene.timeline_id)
        ?.versions.findLast((version) => version.ready)?.created_at
    );
    const isTakeFromPreviousVideo =
      newestFinishedTakeCreatedAtMs !== null &&
      newestFinishedTakeCreatedAtMs <= previousVideoCreatedAtMs;
    return isTakeFromPreviousVideo
      ? { ...scene, status: "waiting", url: null, poster_url: null }
      : scene;
  });
};
