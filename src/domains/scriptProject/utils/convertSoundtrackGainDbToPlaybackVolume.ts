const DECIBEL_LOGARITHM_BASE = 10;
const DECIBELS_PER_TENFOLD_AMPLITUDE = 20;
const FULL_PLAYBACK_VOLUME = 1;

export const convertSoundtrackGainDbToPlaybackVolume = (
  gainDb: number
): number =>
  Math.min(
    FULL_PLAYBACK_VOLUME,
    DECIBEL_LOGARITHM_BASE ** (gainDb / DECIBELS_PER_TENFOLD_AMPLITUDE)
  );
