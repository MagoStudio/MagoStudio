type Params = {
  cutDurationSeconds: number;
  minSeconds: number;
  maxSeconds: number;
};

export const clampSoundtrackDurationSeconds = ({
  cutDurationSeconds,
  minSeconds,
  maxSeconds
}: Params) => Math.min(Math.max(cutDurationSeconds, minSeconds), maxSeconds);
