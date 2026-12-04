const FULL_TIMELINE_PERCENT = 100;

type Params = {
  cutTotalDurationFrames: number;
  soundtrackDurationFrames: number;
};

export interface SoundtrackOnCutTimeline {
  soundtrackWithinCutWidthPercent: number;
  cutWithoutSoundtrackFrames: number;
}

export const measureSoundtrackOnCutTimeline = ({
  cutTotalDurationFrames,
  soundtrackDurationFrames
}: Params): SoundtrackOnCutTimeline => {
  if (cutTotalDurationFrames <= 0)
    return {
      soundtrackWithinCutWidthPercent: 0,
      cutWithoutSoundtrackFrames: 0
    };

  const soundtrackWithinCutFrames = Math.min(
    cutTotalDurationFrames,
    soundtrackDurationFrames
  );

  return {
    soundtrackWithinCutWidthPercent:
      (soundtrackWithinCutFrames / cutTotalDurationFrames) *
      FULL_TIMELINE_PERCENT,
    cutWithoutSoundtrackFrames:
      cutTotalDurationFrames - soundtrackWithinCutFrames
  };
};
