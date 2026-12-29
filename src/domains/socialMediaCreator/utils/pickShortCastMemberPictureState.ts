import type { ShortCastMember } from "@schemas/short";

import { isShortCastMemberPictureBeingDrawn } from "./isShortCastMemberPictureBeingDrawn";

export type ShortCastMemberPictureState =
  | "waiting"
  | "beingDrawn"
  | "drawn"
  | "failed";

export const pickShortCastMemberPictureState = ({
  castMember,
  isPictureFromFirstCast,
  isShortRunInProgress
}: {
  castMember: ShortCastMember;
  isPictureFromFirstCast: boolean;
  isShortRunInProgress: boolean;
}): ShortCastMemberPictureState => {
  const hasPicture = castMember.url !== null;
  const isOldPictureBeingRedrawnAfterChange =
    hasPicture &&
    !isPictureFromFirstCast &&
    isShortCastMemberPictureBeingDrawn(castMember);
  if (isOldPictureBeingRedrawnAfterChange) return "beingDrawn";
  if (hasPicture) return "drawn";
  if (castMember.status === "rendering") return "beingDrawn";
  if (castMember.status === "failed") return "failed";
  return isShortRunInProgress ? "beingDrawn" : "waiting";
};
