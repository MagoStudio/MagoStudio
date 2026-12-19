import type { ShortCastMember } from "@schemas/short";

export const isShortCastMemberPictureBeingDrawn = (
  castMember: ShortCastMember
) => castMember.status === "waiting" || castMember.status === "rendering";
