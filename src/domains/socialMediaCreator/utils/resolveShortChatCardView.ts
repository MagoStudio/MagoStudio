import { SheetGroup } from "@schemas/scriptProject";
import { Short, ShortChatCard } from "@schemas/short";

export type ShortChatCardChangeState =
  | "shown"
  | "queued"
  | "drawing"
  | "updated"
  | "failed";

export type ShortChatCardView =
  | {
      kind: "asset";
      name: string;
      beforeImageUrl: string | null;
      afterImageUrl: string | null;
      beforeFullSizeImageUrl: string | null;
      afterFullSizeImageUrl: string | null;
      changeState: ShortChatCardChangeState;
      isKeptAsUploaded: boolean;
    }
  | {
      kind: "scene";
      sceneNumber: number | null;
      posterUrl: string | null;
      changeState: ShortChatCardChangeState;
    }
  | { kind: "story" }
  | { kind: "script" };

const resolveChangeStateFromCastMember = ({
  isQueued,
  isPictureNew,
  renderStatus
}: {
  isQueued: boolean;
  isPictureNew: boolean;
  renderStatus: string;
}): ShortChatCardChangeState => {
  if (renderStatus === "failed") return "failed";
  if (renderStatus === "waiting" || renderStatus === "rendering")
    return isQueued ? "queued" : "drawing";
  return isPictureNew ? "updated" : "shown";
};

const resolveChangeState = ({
  card,
  currentAssetId,
  renderStatus
}: {
  card: ShortChatCard;
  currentAssetId: string | null;
  renderStatus: string | undefined;
}): ShortChatCardChangeState => {
  if (card.change === "show") return "shown";
  if (card.queued && currentAssetId === (card.before_asset_id ?? null))
    return "queued";
  if (renderStatus === "failed") return "failed";
  const isNewOneThere =
    currentAssetId !== null &&
    currentAssetId !== (card.before_asset_id ?? null);
  if (isNewOneThere && renderStatus === "ready") return "updated";
  return "drawing";
};

export const resolveShortChatCardView = ({
  card,
  short,
  sheetGroups
}: {
  card: ShortChatCard;
  short: Short | undefined;
  sheetGroups: SheetGroup[];
}): ShortChatCardView | null => {
  if (card.type === "story") return { kind: "story" };
  if (card.type === "script") return { kind: "script" };
  if (card.type === "asset") {
    const castMember = short?.cast.find(
      (member) => member.token === card.token
    );
    if (!castMember) return null;
    const isKeptAsUploaded = castMember.kept_as_uploaded ?? false;
    if (card.change === "show")
      return {
        kind: "asset",
        name: castMember.name,
        beforeImageUrl: null,
        afterImageUrl: castMember.url,
        beforeFullSizeImageUrl: null,
        afterFullSizeImageUrl: castMember.url,
        changeState: "shown",
        isKeptAsUploaded
      };
    const versions =
      sheetGroups.find((group) => group.token === card.token)?.images ?? [];
    // SQLite appends completed renders. Cloud groups arrive newest first.
    const local = short?.engine_id === "minimax_h3_local";
    const versionsNewestFirst = local ? [...versions].reverse() : versions;
    const beforeIndex = versionsNewestFirst.findIndex(
      (image) => image.asset_id === card.before_asset_id
    );
    const beforeImage = versionsNewestFirst[beforeIndex];
    const imageMadeByThisChange =
      card.change === "restore_asset_version"
        ? versionsNewestFirst.find(
            (image) => image.asset_id === castMember.asset_id
          )
        : card.before_asset_id
          ? beforeIndex > 0
            ? versionsNewestFirst[beforeIndex - 1]
            : undefined
          : versionsNewestFirst.at(-1);
    const isBeforeVersionUnknown =
      Boolean(card.before_asset_id) &&
      beforeIndex < 0 &&
      card.change !== "restore_asset_version";
    if (isBeforeVersionUnknown)
      return {
        kind: "asset",
        name: castMember.name,
        beforeImageUrl: null,
        afterImageUrl: castMember.url,
        beforeFullSizeImageUrl: null,
        afterFullSizeImageUrl: castMember.url,
        changeState: resolveChangeStateFromCastMember({
          isQueued: card.queued ?? false,
          isPictureNew:
            Boolean(castMember.asset_id) &&
            castMember.asset_id !== card.before_asset_id,
          renderStatus: castMember.status
        }),
        isKeptAsUploaded
      };
    const changeState: ShortChatCardChangeState = !imageMadeByThisChange
      ? card.queued
        ? "queued"
        : "drawing"
      : imageMadeByThisChange.status === "success" ||
          (local &&
            ["available", "finished"].includes(imageMadeByThisChange.status))
        ? "updated"
        : imageMadeByThisChange.status === "failed"
          ? "failed"
          : "drawing";
    return {
      kind: "asset",
      name: castMember.name,
      beforeImageUrl: beforeImage?.thumbnail_url ?? beforeImage?.url ?? null,
      beforeFullSizeImageUrl: beforeImage?.url ?? null,
      afterFullSizeImageUrl:
        changeState === "updated" ? (imageMadeByThisChange?.url ?? null) : null,
      afterImageUrl:
        changeState === "updated"
          ? (imageMadeByThisChange?.thumbnail_url ??
            imageMadeByThisChange?.url ??
            null)
          : null,
      changeState,
      isKeptAsUploaded
    };
  }
  const scene = short?.scenes.find(
    (shortScene) => shortScene.timeline_id === card.timeline_id
  );
  if (!scene) return null;
  return {
    kind: "scene",
    sceneNumber: scene.number,
    posterUrl: scene.poster_url,
    changeState: resolveChangeState({
      card,
      currentAssetId: scene.asset_id ?? null,
      renderStatus: scene.status
    })
  };
};
