import { Text } from "@components/Text";
import dayjs from "dayjs";

export const StatRow: React.FC<{ label: string; value: string | number }> = ({
  label,
  value
}) => (
  <div className="flex justify-between py-2 border-b border-glyph-stroke-2 last:border-b-0">
    <Text variant="sm" className="text-glyph-secondary">
      {label}
    </Text>
    <Text variant="sm" className="text-glyph-primary font-medium">
      {value}
    </Text>
  </div>
);

const STAT_NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

export const formatStatValue = (
  value: string | number | null | undefined,
  placeholder = "",
  suffix = ""
): string => {
  if (value === null || typeof value === "undefined") {
    return placeholder;
  }

  if (typeof value === "string" && value.trim() === "") {
    return placeholder;
  }

  const numericValue = typeof value === "number" ? value : Number(value);
  if (Number.isFinite(numericValue)) {
    return `${STAT_NUMBER_FORMATTER.format(Math.round(numericValue))}${suffix}`;
  }

  return `${value}${suffix}`;
};

export const formatDate = (value: string): string => {
  const parsed = dayjs(value);
  if (!parsed.isValid()) return value;
  return parsed.format("D MMMM YYYY, HH:mm");
};

const MINUTES_PER_DAY = 1440;
const MINUTES_PER_HOUR = 60;

export const formatDuration = (value: string): string => {
  const minutesMatch = value.match(/(\d+)m/);
  const secondsMatch = value.match(/(\d+)s/);

  const totalMinutes = minutesMatch ? parseInt(minutesMatch[1], 10) : 0;
  const seconds = secondsMatch ? parseInt(secondsMatch[1], 10) : 0;

  const days = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const hours = Math.floor((totalMinutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

  return parts.join(" ");
};
