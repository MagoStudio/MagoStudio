import type { Short } from "@schemas/short";

const describeShortCastPictures = (short: Short) =>
  short.cast
    .map(
      (castMember) =>
        `${castMember.token}:${castMember.asset_id ?? ""}:${castMember.status}`
    )
    .join(",");

export const haveShortCastPicturesChanged = (
  previousShort: Short | undefined,
  nextShort: Short
): boolean =>
  previousShort !== undefined &&
  describeShortCastPictures(previousShort) !==
    describeShortCastPictures(nextShort);
