import { Short } from "@schemas/short";

export const pickShortCoverImageUrl = (
  short: Pick<Short, "scenes" | "cast"> | undefined
): string | null =>
  short?.scenes.find((scene) => !!scene.poster_url)?.poster_url ??
  short?.cast.find((castMember) => !!castMember.url)?.url ??
  null;
