import { Short, ShortStoryArcEntry } from "@schemas/short";

const NO_STORY_ARC_ENTRIES: ShortStoryArcEntry[] = [];

export const listShortStoryArcEntries = (
  short: Short | undefined
): ShortStoryArcEntry[] => {
  if (!short) return NO_STORY_ARC_ENTRIES;
  if (short.arcs) return short.arcs;
  if (!short.arc) return NO_STORY_ARC_ENTRIES;
  return [{ arc: short.arc, message_id: null, created_at: null }];
};
