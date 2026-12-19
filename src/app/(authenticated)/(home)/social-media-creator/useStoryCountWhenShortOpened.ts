import { useState } from "react";

type StoryCountWhenShortOpened = {
  shortId: string;
  storyCount: number;
};

export const useStoryCountWhenShortOpened = ({
  shortId,
  hasShortLoaded,
  storyCount
}: {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  storyCount: number;
}): number | null => {
  const [storyCountWhenOpened, setStoryCountWhenOpened] =
    useState<StoryCountWhenShortOpened | null>(null);
  const hasShortJustOpened =
    shortId !== undefined &&
    hasShortLoaded &&
    storyCountWhenOpened?.shortId !== shortId;
  if (hasShortJustOpened) {
    setStoryCountWhenOpened({ shortId, storyCount });
    return storyCount;
  }
  const isCountForAnotherShort =
    storyCountWhenOpened === null || storyCountWhenOpened.shortId !== shortId;
  if (isCountForAnotherShort) return null;
  return storyCountWhenOpened.storyCount;
};
