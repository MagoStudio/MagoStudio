const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

export const formatElapsedTime = (elapsedMs: number): string => {
  const totalSeconds = Math.max(
    0,
    Math.floor(elapsedMs / MILLISECONDS_PER_SECOND)
  );
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};
