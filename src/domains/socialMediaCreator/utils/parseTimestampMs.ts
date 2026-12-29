export const parseTimestampMs = (timestamp: string | null | undefined) => {
  const timestampMs = Date.parse(timestamp ?? "");
  return Number.isNaN(timestampMs) ? null : timestampMs;
};
