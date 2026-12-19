import { ShortStory } from "@schemas/short";

import { pickShortStoryEntryName } from "./pickShortStoryEntryName";
import { ShortStorySummary } from "./shortStorySummary";

export const buildShortStorySummaryFromStory = (
  story: ShortStory
): ShortStorySummary => ({
  logline: story.logline,
  characters: story.characters.map(pickShortStoryEntryName),
  places: story.places,
  genre: story.genre,
  lengthS: story.length_s,
  beats: story.beats
});
