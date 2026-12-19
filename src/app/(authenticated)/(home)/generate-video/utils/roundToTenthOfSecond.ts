const TENTHS_PER_SECOND = 10;

export const roundToTenthOfSecond = (seconds: number): number =>
  Math.round(seconds * TENTHS_PER_SECOND) / TENTHS_PER_SECOND;
