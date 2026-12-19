import { Short, ShortStoryEntry } from "@schemas/short";

const NO_SHORT_STORIES: ShortStoryEntry[] = [];

export const listShortStories = (short: Short | undefined): ShortStoryEntry[] =>
  short?.stories ?? NO_SHORT_STORIES;
