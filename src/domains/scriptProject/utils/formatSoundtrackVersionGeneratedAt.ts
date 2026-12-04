import dayjs from "dayjs";

export const formatSoundtrackVersionGeneratedAt = (
  generatedAtIsoTimestamp: string
): string => dayjs(generatedAtIsoTimestamp).format("HH:mm DD.MM.YYYY");
