export const sumReferenceAudioSeconds = (
  readyClipDurationsSeconds: number[]
): number =>
  readyClipDurationsSeconds.reduce((total, seconds) => total + seconds, 0);
